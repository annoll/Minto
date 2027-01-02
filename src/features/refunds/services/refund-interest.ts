import { eq } from "drizzle-orm";
import type { db } from "../../../db/client";
import { installmentItems } from "../../../db/schema";

type Tx = Pick<typeof db, "select" | "update">;

/**
 * Brings the interest still to be billed in line with the principal left after
 * refunds. What was billed stays. Worked out from the item alone, so removing a
 * refund puts back exactly what it took.
 */
export function scaleInterest(tx: Tx, planId: string, now: number) {
  const today = new Date(now).setHours(0, 0, 0, 0);

  for (const item of tx
    .select()
    .from(installmentItems)
    .where(eq(installmentItems.planId, planId))
    .all()) {
    if (item.chargeTransactionId !== null || item.billingDate < today) continue;
    if (item.principalAmount === 0) continue;

    const left = item.principalAmount - item.refundedPrincipal;
    const refundedInterest =
      item.interestAmount - Math.round((item.interestAmount * left) / item.principalAmount);
    if (refundedInterest === item.refundedInterest) continue;

    tx.update(installmentItems)
      .set({ refundedInterest, updatedAt: now })
      .where(eq(installmentItems.id, item.id))
      .run();
  }
}
