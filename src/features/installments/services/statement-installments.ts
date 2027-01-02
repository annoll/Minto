import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  installmentItems,
  installmentPayments,
  installmentPlans,
  transactions,
} from "../../../db/schema";
import { listStatementCredits } from "../../refunds/services/refund-queries";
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
      // The posted interest and fees, before any of them was waived.
      charged: transactions.amount,
    })
    .from(installmentItems)
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .leftJoin(transactions, eq(installmentItems.chargeTransactionId, transactions.id))
    .where(eq(installmentPlans.walletId, walletId))
    .all();
  const purchaseIds = new Set<string>();

  const billed = rows.map(({ item, purchaseId, origin, addedAt, charged }) => {
    if (purchaseId) purchaseIds.add(purchaseId);

    const { principal, interest, fee } = getNetAmounts(item);
    const before = origin === "existing" && item.billingDate < startOfDay(addedAt);

    // A waived charge is still on the statement as an expense: take it off.
    const waived = charged === null ? 0 : Math.max(charged - interest - fee, 0);
    const amount = principal + (before ? interest + fee : 0) - waived;

    return { date: item.billingDate, amount };
  });

  const allocated = database
    .select({
      transactionId: installmentPayments.transactionId,
      date: installmentItems.billingDate,
      amount: installmentPayments.amount,
    })
    .from(installmentPayments)
    .innerJoin(installmentItems, eq(installmentPayments.itemId, installmentItems.id))
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(eq(installmentPlans.walletId, walletId))
    .all();
  // A settlement's extra charge is paid at once, not from the last statement.
  const fees = database
    .select({
      transactionId: installmentPlans.settlementTransactionId,
      date: transactions.date,
      amount: transactions.amount,
    })
    .from(installmentPlans)
    .innerJoin(transactions, eq(installmentPlans.settlementFeeTransactionId, transactions.id))
    .where(eq(installmentPlans.walletId, walletId))
    .all();

  return {
    purchaseIds,
    billed: [...billed, ...listStatementCredits(walletId, database)],
    allocated: [...allocated, ...fees],
  };
}
