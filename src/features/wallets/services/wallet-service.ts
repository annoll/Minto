import { asc, eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { wallets } from "../../../db/schema";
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
