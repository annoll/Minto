import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "../../../db/client";
import { goalContributions, installmentPlans, refunds, transactions, wallets } from "../../../db/schema";
import { getRefundedFromWallet } from "../../refunds/services/refund-queries";
import { hasActivePlans } from "../../installments/services/item-status";
import {
  validateWalletInput,
  type CreditSubtype,
  type WalletInput,
} from "../utils/wallet-validation";

type WalletDatabase = typeof db;

// Transaction callbacks here are synchronous on purpose: the Expo SQLite driver
// commits as soon as the callback returns, so queries after an `await` would
// run outside the transaction and couldn't roll back.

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
  return database.transaction((tx) => {
    const wallet = tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .get();

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (!wallet.isArchived) {
      if (wallet.type === "credit" && hasActivePlans(tx, walletId)) {
        throw new WalletInUseError(
          "This card still has active installments. Settle, cancel or finish them first.",
        );
      }

      tx.update(wallets)
        .set({ isArchived: true, updatedAt: Date.now() })
        .where(eq(wallets.id, walletId))
        .run();
    }

    return { id: walletId, isArchived: true };
  });
}

/** Thrown when a wallet can't be deleted because other records point to it. */
export class WalletInUseError extends Error {
  constructor(
    message = "This wallet has transactions, so it can't be deleted. Archive it instead.",
  ) {
    super(message);
    this.name = "WalletInUseError";
  }
}

export async function getWallet(walletId: string, database: WalletDatabase = db) {
  const [wallet] = await database
    .select()
    .from(wallets)
    .where(eq(wallets.id, walletId))
    .limit(1);

  return wallet ?? null;
}

/** What can change after a wallet is created. The type and starting balance can't. */
export type WalletChanges = {
  name?: string;
  styleColor?: string | null;
  styleIcon?: string | null;
  styleBrand?: string | null;
  creditSubtype?: CreditSubtype | null;
  /** Integer centavos. */
  creditLimit?: number | null;
  billingDay?: number | null;
  dueDay?: number | null;
};

/**
 * Applies the changes on top of the saved wallet and validates the result
 * with the same rules as `createWallet`, so a credit wallet can't end up
 * without its subtype, for example.
 */
export async function updateWallet(
  walletId: string,
  changes: WalletChanges,
  database: WalletDatabase = db,
) {
  return database.transaction((tx) => {
    const wallet = tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .get();

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    const data = validateWalletInput({
      id: wallet.id,
      name: wallet.name,
      type: wallet.type,
      startingBalance: wallet.startingBalance,
      styleColor: wallet.styleColor,
      styleIcon: wallet.styleIcon,
      styleBrand: wallet.styleBrand,
      creditSubtype: wallet.creditSubtype,
      creditLimit: wallet.creditLimit,
      billingDay: wallet.billingDay,
      dueDay: wallet.dueDay,
      ...changes,
    });

    const values = {
      name: data.name,
      styleColor: data.styleColor,
      styleIcon: data.styleIcon,
      styleBrand: data.styleBrand,
      creditSubtype: data.creditSubtype,
      creditLimit: data.creditLimit,
      billingDay: data.billingDay,
      dueDay: data.dueDay,
      updatedAt: Date.now(),
    };

    tx.update(wallets).set(values).where(eq(wallets.id, walletId)).run();

    return { ...wallet, ...values };
  });
}

export type AdjustmentInput = {
  /** The id of the "adjustment" transaction to record. */
  id: string;
  walletId: string;
  /** What the wallet really holds, in integer centavos. */
  balance: number;
};

/**
 * Sets the balance to what the wallet really holds and records the difference
 * as an "adjustment" transaction: positive when the balance went up, negative
 * when it went down. The starting balance is left alone, and nothing happens
 * if the balance is already right. Credit wallets change by paying them.
 */
export async function adjustBalance(
  { id, walletId, balance }: AdjustmentInput,
  database: WalletDatabase = db,
) {
  if (!Number.isSafeInteger(balance) || balance < 0) {
    throw new Error("Balance must be a whole number of centavos, zero or more.");
  }

  return database.transaction((tx) => {
    const wallet = tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .get();

    if (!wallet) {
      throw new Error("Wallet not found.");
    }
    if (wallet.isArchived) {
      throw new Error(`${wallet.name} is archived.`);
    }
    if (wallet.type === "credit") {
      throw new Error("A credit wallet's balance can't be adjusted.");
    }

    const difference = balance - wallet.balance;

    if (!Number.isSafeInteger(difference)) {
      throw new Error("Amount is too large.");
    }

    if (difference !== 0) {
      const now = Date.now();

      tx.update(wallets)
        .set({ balance, updatedAt: now })
        .where(eq(wallets.id, walletId))
        .run();
      tx.insert(transactions)
        .values({
          id,
          type: "adjustment",
          amount: difference,
          balanceAfter: balance,
          walletId,
          date: now,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }

    return { id: walletId, balance, difference };
  });
}

/** Brings an archived wallet back. Restoring a wallet that isn't archived does nothing. */
export async function restoreWallet(
  walletId: string,
  database: WalletDatabase = db,
) {
  return database.transaction((tx) => {
    const wallet = tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .get();

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.isArchived) {
      tx.update(wallets)
        .set({ isArchived: false, updatedAt: Date.now() })
        .where(eq(wallets.id, walletId))
        .run();
    }

    return { id: walletId, isArchived: false };
  });
}

/**
 * Permanently deletes a wallet. Only a wallet nothing refers to can be
 * deleted: one with transactions (as the source or the destination of a
 * transfer) or goal contributions throws `WalletInUseError`, because
 * deleting it would break that history. Archive those instead.
 */
export async function deleteWallet(
  walletId: string,
  database: WalletDatabase = db,
) {
  return database.transaction((tx) => {
    const wallet = tx
      .select()
      .from(wallets)
      .where(eq(wallets.id, walletId))
      .get();

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    const transactionCount = tx
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(
        or(
          eq(transactions.walletId, walletId),
          eq(transactions.destinationWalletId, walletId),
        ),
      )
      .get();

    const contributionCount = tx
      .select({ count: sql<number>`count(*)` })
      .from(goalContributions)
      .where(eq(goalContributions.walletId, walletId))
      .get();

    // An older debt can have a plan and no transaction.
    const planCount = tx
      .select({ count: sql<number>`count(*)` })
      .from(installmentPlans)
      .where(eq(installmentPlans.walletId, walletId))
      .get();

    // A refund taken whole by an obligation leaves no transaction on this one.
    const refunded = tx
      .select({ count: sql<number>`count(*)` })
      .from(refunds)
      .where(eq(refunds.destinationWalletId, walletId))
      .get();

    if (
      Number(refunded?.count ?? 0) > 0 ||
      Number(transactionCount?.count ?? 0) > 0 ||
      Number(contributionCount?.count ?? 0) > 0 ||
      Number(planCount?.count ?? 0) > 0
    ) {
      throw new WalletInUseError();
    }

    tx.delete(wallets).where(eq(wallets.id, walletId)).run();

    return { id: walletId };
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

  const refunded = getRefundedFromWallet(walletId, database);

  return { income: totalOf("income"), expense: totalOf("expense") - refunded };
}
