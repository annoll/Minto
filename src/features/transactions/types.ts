import type { categories } from "../../db/schema";

export type Category = typeof categories.$inferSelect;

/** The transaction types the add form records. Transfers live in wallets. */
export type EntryType = "expense" | "income";
