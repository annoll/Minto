import type { categories } from "../../db/schema";

export type Category = typeof categories.$inferSelect;

/** The transaction types the add form records. Transfers live in wallets. */
export type EntryType = "expense" | "income";

/** A saved transaction with the names a list needs to show it. */
export type TransactionEntry = {
  id: string;
  type: "income" | "expense" | "transfer" | "adjustment";
  /** Integer centavos. Only an adjustment can be negative. */
  amount: number;
  note: string | null;
  /** Milliseconds. */
  date: number;
  walletId: string;
  destinationWalletId: string | null;
  walletName: string;
  destinationName: string | null;
  destinationType: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  subcategoryName?: string | null;
  /** What was refunded of this expense. */
  refundedAmount?: number;
  refundId?: string | null;
  refundWalletId?: string | null;
  refundCategoryName?: string | null;
  refundCategoryIcon?: string | null;
  refundCategoryColor?: string | null;
};

/** One transaction with what its details screen needs on top of a list row. */
export type TransactionDetails = TransactionEntry & {
  walletType: string;
  walletArchived: boolean;
  categoryId: string | null;
  subcategoryId?: string | null;
  /** An adjustment's new balance. Null when it wasn't recorded. */
  balanceAfter: number | null;
  /** Null when there is no destination wallet. */
  destinationArchived: boolean | null;
};
