import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../../db/client";
import { transactions, wallets } from "../../../db/schema";
import {
  validateWalletInput,
  type WalletInput,
} from "../utils/wallet-validation";

type WalletDatabase = typeof db;

export async function createWallet(
  input: WalletInput,
  database: WalletDatabase = db,
) {
  const data = validateWalletInput(input);
  const now = Date.now();

  const wallet = {
    ...data,
    balance: data.startingBalance,
    isArchived: false,
    currency: "PHP",
    createdAt: now,
    updatedAt: now,
  };

  await database.insert(wallets).values(wallet);

  return wallet;
}

export async function listWallets(
  options: { includeArchived?: boolean } = {},
  database: WalletDatabase = db,
) {
  const query = database.select().from(wallets);

  if (options.includeArchived) {
    return query.orderBy(asc(wallets.createdAt), asc(wallets.id));
  }

  return query
    .where(eq(wallets.isArchived, false))
    .orderBy(asc(wallets.createdAt), asc(wallets.id));
}

/**
 * Wallets are archived instead of deleted so their transaction history stays
 * intact. Archiving an already archived wallet does nothing.
 */
export async function archiveWallet(
  walletId: string,
  database: WalletDatabase = db,
) {
  return database.transaction(async (tx) => {
    const [wallet] = await tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .limit(1);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (!wallet.isArchived) {
      await tx
        .update(wallets)
        .set({ isArchived: true, updatedAt: Date.now() })
        .where(eq(wallets.id, walletId));
    }

    return { id: walletId, isArchived: true };
  });
}

/**
 * Total income and expense recorded on one wallet, in centavos. Transfers are
 * not counted, because they move money between wallets rather than earn or spend it.
 */
export async function getWalletFlow(walletId: string, database: WalletDatabase = db) {
  const rows = await database
    .select({
      type: transactions.type,
      total: sql<number>`coalesce(sum(${transactions.amount}), 0)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.walletId, walletId),
        inArray(transactions.type, ["income", "expense"]),
      ),
    )
    .groupBy(transactions.type);

  const totalOf = (type: "income" | "expense") =>
    Number(rows.find((row) => row.type === type)?.total ?? 0);

  return { income: totalOf("income"), expense: totalOf("expense") };
}
