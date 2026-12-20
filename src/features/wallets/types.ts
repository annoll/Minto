import type { wallets } from "../../db/schema";

/** A wallet row as stored in the database. Balances are integer centavos. */
export type Wallet = typeof wallets.$inferSelect;
