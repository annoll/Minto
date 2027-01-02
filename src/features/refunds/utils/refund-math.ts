export type RefundStatus = "none" | "partial" | "full";

export function getRefundStatus(purchase: number, refunded: number): RefundStatus {
  if (refunded <= 0) return "none";

  return refunded >= purchase ? "full" : "partial";
}

export const REFUND_STATUS_LABELS = { partial: "Partially refunded", full: "Fully refunded" };

/**
 * `amount` shared out in proportion to `weights`, in whole centavos, never more
 * than a weight. `amount` must not pass their total.
 */
export function splitByWeight(amount: number, weights: readonly number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  // BigInt keeps the product exact for any amounts.
  const shares = weights.map((weight) =>
    total === 0 ? 0 : Number((BigInt(amount) * BigInt(weight)) / BigInt(total)),
  );
  let left = total === 0 ? 0 : amount - shares.reduce((sum, share) => sum + share, 0);

  // The centavos that didn't divide go to the last ones.
  for (let index = shares.length - 1; left > 0 && index >= 0; index -= 1) {
    const extra = Math.min(left, weights[index] - shares[index]);
    shares[index] += extra;
    left -= extra;
  }

  return shares;
}
