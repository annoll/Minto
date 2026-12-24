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
};
