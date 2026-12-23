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

/** Thrown when a card payment is bigger than what is owed. */
export class OverpaymentError extends Error {
  constructor(cardName: string) {
    super(`That's more than what is owed on ${cardName}.`);
    this.name = "OverpaymentError";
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

type WalletRow = typeof wallets.$inferSelect;

/**
 * Takes `amount` from the source, adds it to the destination and records one
 * "transfer" transaction. `validate` rejects the wallet pair by throwing.
 *
 * The callback is synchronous on purpose. The Expo SQLite driver commits as
 * soon as the callback returns, so with an `async` callback the queries after
 * the first `await` would run outside the transaction and couldn't roll back.
 */
async function moveMoney(
  input: TransferInput,
  database: WalletDatabase,
  validate: (source: WalletRow, destination: WalletRow) => void,
) {
  const { id, sourceWalletId, destinationWalletId, amount } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Amount must be a positive integer in centavos.");
  }

  if (sourceWalletId === destinationWalletId) {
    throw new Error("Choose two different wallets.");
  }

  return database.transaction((tx) => {
    const findActive = (walletId: string) => {
      const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

      if (!wallet) throw new Error("Wallet not found.");
      if (wallet.isArchived) throw new Error(`${wallet.name} is archived.`);

      return wallet;
    };

    const source = findActive(sourceWalletId);
    const destination = findActive(destinationWalletId);
    validate(source, destination);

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

/**
 * Moves money between two wallets. Credit wallets aren't allowed here: use
 * `createCardPayment` to pay one.
 */
export async function createTransfer(
  input: TransferInput,
  database: WalletDatabase = db,
) {
  return moveMoney(input, database, (source, destination) => {
    if (source.type === "credit" || destination.type === "credit") {
      throw new Error("Transfers can't use a credit wallet.");
    }
  });
}

/**
 * Pays a credit wallet (the destination) from another wallet. The card's
 * balance is negative while money is owed, so paying brings it towards zero,
 * and it can't go past zero.
 */
export async function createCardPayment(
  input: TransferInput,
  database: WalletDatabase = db,
) {
  return moveMoney(input, database, (source, card) => {
    if (source.type === "credit") {
      throw new Error("A card can't be paid from a credit wallet.");
    }
    if (card.type !== "credit") {
      throw new Error("Only a credit wallet can be paid.");
    }
    if (input.amount > -card.balance) {
      throw new OverpaymentError(card.name);
    }
  });
}
