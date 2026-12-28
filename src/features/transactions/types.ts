import type { categories } from "../../db/schema";

export type Category = typeof categories.$inferSelect;

/** The transaction types the add form records. Transfers live in wallets. */
export type EntryType = "expense" | "income";

export type TransactionType = "income" | "expense" | "transfer" | "adjustment";

/**
 * A saved transaction with the names a list needs to show it. A "goal" row is
 * not a transaction but money a goal moved, shown in the same lists.
 */
export type TransactionEntry = {
  id: string;
  type: TransactionType | "goal";
  /** Integer centavos. Only an adjustment or a goal row can be negative. */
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
  /** Only on goal rows, whose icon and color are in the category fields. */
  goalId?: string;
  goalName?: string;
};

/** One transaction with what its details screen needs on top of a list row. */
export type TransactionDetails = Omit<TransactionEntry, "type"> & {
  type: TransactionType;
  walletType: string;
  walletArchived: boolean;
  categoryId: string | null;
  /** An adjustment's new balance. Null when it wasn't recorded. */
  balanceAfter: number | null;
  /** Null when there is no destination wallet. */
  destinationArchived: boolean | null;
};
