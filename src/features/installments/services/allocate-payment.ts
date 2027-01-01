import { eq, sql } from "drizzle-orm";
import type { db } from "../../../db/client";
import { installmentPayments, installmentPlans } from "../../../db/schema";
import { getNetAmounts, isBilled } from "../utils/amounts";
import { listWalletItems } from "./item-status";

type Tx = Pick<typeof db, "select" | "insert">;

/** Whether a wallet has anything to allocate to. */
export function hasPlans(tx: Pick<typeof db, "select">, walletId: string) {
  const found = tx
    .select({ count: sql<number>`count(*)` })
    .from(installmentPlans)
    .where(eq(installmentPlans.walletId, walletId))
    .get();

  return Number(found?.count ?? 0) > 0;
}

export function insertAllocation(
  tx: Pick<typeof db, "insert">,
  itemId: string,
  transactionId: string,
  amount: number,
) {
  const now = Date.now();

  tx.insert(installmentPayments)
    .values({
      // The same payment can't reach the same item twice.
      id: `${transactionId}_${itemId}`,
      itemId,
      transactionId,
      amount,
      createdAt: now,
      updatedAt: now,
    })
    .run();
}

/**
 * Gives a card payment to the billed installments still unpaid, the oldest
 * first. What is left over pays the card's other spending.
 */
export function allocatePayment(
  tx: Tx,
  payment: { id: string; walletId: string; amount: number; date: number },
) {
  let left = payment.amount;

  for (const item of listWalletItems(tx, payment.walletId)) {
    if (left === 0) break;
    // Billed by the day the payment was made.
    if (!isBilled(item, new Date(payment.date))) continue;

    const net = getNetAmounts(item);
    const share = Math.min(left, net.principal + net.interest + net.fee - item.paid);
    if (share <= 0) continue;

    insertAllocation(tx, item.id, payment.id, share);
    left -= share;
  }
}
