import { and, eq, gte } from "drizzle-orm";
import { db } from "../../../db/client";
import { installmentItems, installmentPayments, installmentPlans } from "../../../db/schema";
import { getLastClosing } from "../../wallets/utils/statement-balance";

/**
 * Installment principal on a wallet that is owed but billed only from `from`
 * (milliseconds) onwards, less what was already paid towards it. No closed
 * statement can ask for this part of the debt.
 */
export function getUnbilledPrincipal(
  walletId: string,
  from: number,
  database: Pick<typeof db, "select"> = db,
) {
  const rows = database
    .select({
      id: installmentItems.id,
      principal: installmentItems.principalAmount,
      interest: installmentItems.interestAmount,
      fee: installmentItems.feeAmount,
      waived: installmentItems.waivedAmount,
      refunded: installmentItems.refundedPrincipal,
      refundedInterest: installmentItems.refundedInterest,
      paid: installmentPayments.amount,
    })
    .from(installmentItems)
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .leftJoin(installmentPayments, eq(installmentPayments.itemId, installmentItems.id))
    .where(and(eq(installmentPlans.walletId, walletId), gte(installmentItems.billingDate, from)))
    .all();
  // One row per payment, so an item can appear more than once.
  const left = new Map<string, number>();

  for (const row of rows) {
    // Interest and fees that are waived were never part of the principal.
    const forgiven = Math.max(row.waived - (row.interest - row.refundedInterest) - row.fee, 0);
    const owed = left.get(row.id) ?? row.principal - row.refunded - forgiven;
    left.set(row.id, owed - (row.paid ?? 0));
  }

  return [...left.values()].reduce((total, owed) => total + Math.max(owed, 0), 0);
}

/** Where a card's unbilled installments start, for what is due next. */
export function getUnbilledFrom(billingDay: number | null, today: Date) {
  // Without a statement day, a payment is billed on its own date, today's included.
  const last = billingDay ? getLastClosing(billingDay, today) : today;

  return new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1).getTime();
}
