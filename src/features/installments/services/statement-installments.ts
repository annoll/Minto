import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { installmentItems, installmentPlans } from "../../../db/schema";
import { getNetAmounts } from "../utils/amounts";

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/**
 * How installments change a wallet's statements: the purchases that aren't
 * billed at once, and what each payment of a plan bills instead. Interest and
 * fees are left to their posted expenses, except those billed before an older
 * debt was added, which have none.
 */
export function getStatementInstallments(walletId: string, database: typeof db = db) {
  const rows = database
    .select({
      item: installmentItems,
      purchaseId: installmentPlans.purchaseTransactionId,
      origin: installmentPlans.origin,
      addedAt: installmentPlans.createdAt,
    })
    .from(installmentItems)
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(eq(installmentPlans.walletId, walletId))
    .all();
  const purchaseIds = new Set<string>();

  const billed = rows.map(({ item, purchaseId, origin, addedAt }) => {
    if (purchaseId) purchaseIds.add(purchaseId);

    const { principal, interest, fee } = getNetAmounts(item);
    const before = origin === "existing" && item.billingDate < startOfDay(addedAt);

    return { date: item.billingDate, amount: principal + (before ? interest + fee : 0) };
  });

  return { purchaseIds, billed };
}
