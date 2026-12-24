import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db } from "../../../db/client";
import { categories, transactions, wallets } from "../../../db/schema";
import type { EntryType, TransactionEntry } from "../types";
import { checkAmount } from "../utils/check-amount";

type TransactionDatabase = typeof db;

/** A rule the entry breaks. Its message is safe to show to the user. */
export class TransactionRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransactionRuleError";
  }
}

export type EntryInput = {
  id: string;
  type: EntryType;
  /** Integer centavos. */
  amount: number;
  walletId: string;
  categoryId: string;
  note?: string | null;
  /** Milliseconds. */
  date: number;
};

/** The visible top-level categories of one type, in their seeded order. */
export async function listCategories(
  type: EntryType,
  database: TransactionDatabase = db,
) {
  return database
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.type, type),
        eq(categories.isHidden, false),
        isNull(categories.parentCategoryId),
      ),
    )
    .orderBy(asc(categories.createdAt), asc(categories.id));
}

/**
 * Transactions of every type, newest first. `limit` keeps only that many, and
 * `walletId` only those that changed that wallet, incoming transfers included.
 */
export async function listTransactions(
  { limit, walletId }: { limit?: number; walletId?: string } = {},
  database: TransactionDatabase = db,
): Promise<TransactionEntry[]> {
  const destination = alias(wallets, "destination");
  const query = database
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      note: transactions.note,
      walletId: transactions.walletId,
      destinationWalletId: transactions.destinationWalletId,
      date: transactions.date,
      walletName: wallets.name,
      destinationName: destination.name,
      destinationType: destination.type,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .leftJoin(destination, eq(transactions.destinationWalletId, destination.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      walletId
        ? or(
            eq(transactions.walletId, walletId),
            eq(transactions.destinationWalletId, walletId),
          )
        : undefined,
    )
    .orderBy(desc(transactions.date), desc(transactions.createdAt), desc(transactions.id));

  return limit ? query.limit(limit) : query;
}

/**
 * Records an expense or income and updates the wallet balance together. An
 * expense on a credit wallet lowers its balance, which raises what is owed.
 */
export async function createEntry(
  input: EntryInput,
  database: TransactionDatabase = db,
) {
  const { id, type, amount, walletId, categoryId, date } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new TransactionRuleError("Enter an amount above zero.");
  }

  // Synchronous on purpose: the Expo SQLite driver commits as soon as the
  // callback returns.
  return database.transaction((tx) => {
    const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

    if (!wallet) throw new TransactionRuleError("Wallet not found.");
    if (wallet.isArchived) {
      throw new TransactionRuleError(`${wallet.name} is archived.`);
    }
    if (type === "income" && wallet.type === "credit") {
      throw new TransactionRuleError("Income can't go to a credit wallet.");
    }

    const category = tx
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .get();

    if (!category || category.type !== type) {
      throw new TransactionRuleError("Choose a category.");
    }

    const { error } = checkAmount(type, wallet, amount);
    if (error) throw new TransactionRuleError(error);

    const balance = wallet.balance + (type === "income" ? amount : -amount);

    if (!Number.isSafeInteger(balance)) {
      throw new TransactionRuleError("Amount is too large.");
    }

    const now = Date.now();
    const entry = {
      id,
      type,
      amount,
      walletId,
      categoryId,
      note: input.note?.trim() || null,
      date,
      createdAt: now,
      updatedAt: now,
    };

    tx.update(wallets)
      .set({ balance, updatedAt: now })
      .where(eq(wallets.id, walletId))
      .run();
    tx.insert(transactions).values(entry).run();

    return entry;
  });
}
