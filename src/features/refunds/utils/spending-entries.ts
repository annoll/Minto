import type { TransactionEntry } from "../../transactions/types";

/**
 * What counts as spending: expenses, and refunds as spending taken back from
 * the purchase's wallet and category. The parts of a split refund add up.
 */
export function toSpending(entries: readonly TransactionEntry[]): TransactionEntry[] {
  return entries.flatMap((entry) => {
    if (entry.type === "expense") return [entry];
    if (!entry.refundId) return [];

    return [
      {
        ...entry,
        type: "expense" as const,
        amount: -entry.amount,
        walletId: entry.refundWalletId ?? entry.walletId,
        categoryName: entry.refundCategoryName ?? null,
        categoryIcon: entry.refundCategoryIcon ?? null,
        categoryColor: entry.refundCategoryColor ?? null,
      },
    ];
  });
}
