import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { transactions, wallets } from "../../../db/schema";

type WalletDatabase = typeof db;

/** Thrown when the source wallet holds less than the amount being moved. */
export class InsufficientBalanceError extends Error {
  constructor(walletName: string) {
    super(`${walletName} doesn't have enough balance for this transfer.`);
    this.name = "InsufficientBalanceError";
  }
}

export type TransferInput = {
  id: string;
  sourceWalletId: string;
  destinationWalletId: string;
  /** Integer centavos. */
  amount: number;
  note?: string | null;
  /** Milliseconds. Defaults to now. */
  date?: number;
};

/**
 * Moves money from one wallet to another and records it as one "transfer"
 * transaction. Credit wallets aren't allowed here: paying a card has its own
 * rules.
 *
 * The callback is synchronous on purpose. The Expo SQLite driver commits as
 * soon as the callback returns, so with an `async` callback the queries after
 * the first `await` would run outside the transaction and couldn't roll back.
 */
export async function createTransfer(
  input: TransferInput,
  database: WalletDatabase = db,
) {
  const { id, sourceWalletId, destinationWalletId, amount } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Amount must be a positive integer in centavos.");
  }

  if (sourceWalletId === destinationWalletId) {
    throw new Error("Choose two different wallets.");
  }

  return database.transaction((tx) => {
    const findUsable = (walletId: string) => {
      const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

      if (!wallet) throw new Error("Wallet not found.");
      if (wallet.isArchived) throw new Error(`${wallet.name} is archived.`);
      if (wallet.type === "credit") {
        throw new Error("Transfers can't use a credit wallet.");
      }

      return wallet;
    };

    const source = findUsable(sourceWalletId);
    const destination = findUsable(destinationWalletId);

    if (source.balance < amount) {
      throw new InsufficientBalanceError(source.name);
    }

    const destinationBalance = destination.balance + amount;

    if (!Number.isSafeInteger(destinationBalance)) {
      throw new Error("Amount is too large.");
    }

    const now = Date.now();
    const transfer = {
      id,
      type: "transfer" as const,
      amount,
      walletId: sourceWalletId,
      destinationWalletId,
      note: input.note ?? null,
      date: input.date ?? now,
      createdAt: now,
      updatedAt: now,
    };

    tx.update(wallets)
      .set({ balance: source.balance - amount, updatedAt: now })
      .where(eq(wallets.id, sourceWalletId))
      .run();
    tx.update(wallets)
      .set({ balance: destinationBalance, updatedAt: now })
      .where(eq(wallets.id, destinationWalletId))
      .run();
    tx.insert(transactions).values(transfer).run();

    return transfer;
  });
}
