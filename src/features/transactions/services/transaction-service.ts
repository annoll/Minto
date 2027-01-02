import { and, asc, desc, eq, gte, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db } from "../../../db/client";
import { categories, refunds, transactions, wallets } from "../../../db/schema";
import { hasPlans } from "../../installments/services/allocate-payment";
import { findInstallmentLink } from "../../installments/services/installment-links";
import { getUnbilledPrincipal } from "../../installments/services/unbilled-principal";
import { findRefundLink } from "../../refunds/services/refund-links";
import type { EntryType, TransactionDetails, TransactionEntry } from "../types";
import { balanceEffects } from "../utils/balance-effects";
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
  /** One of the category's subcategories. */
  subcategoryId?: string | null;
  note?: string | null;
  /** Milliseconds. */
  date: number;
};

/** The new values of a saved transaction. Its type can't change. */
export type TransactionChanges = { id: string; note: string } & (
  | {
      type: EntryType;
      /** Integer centavos. */
      amount: number;
      walletId: string;
      categoryId: string;
      /** Left out, it stays as it is unless the category changes. */
      subcategoryId?: string | null;
      /** Milliseconds. */
      date: number;
    }
  | {
      type: "transfer";
      amount: number;
      walletId: string;
      destinationWalletId: string;
      date: number;
    }
  | {
      type: "adjustment";
      /** What the wallet really held, in centavos. */
      balance: number;
    }
);

/**
 * The top-level categories of one type that are in use: built-in ones in their
 * seeded order, then the user's own, then "Other". `keepId` also includes that
 * one if it was removed, and `withRemoved` includes all removed ones.
 */
export async function listCategories(
  type: EntryType,
  database: TransactionDatabase = db,
  { keepId, withRemoved }: { keepId?: string | null; withRemoved?: boolean } = {},
) {
  const inUse = eq(categories.isHidden, false);
  const rows = await database
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.type, type),
        withRemoved ? undefined : keepId ? or(inUse, eq(categories.id, keepId)) : inUse,
        isNull(categories.parentCategoryId),
      ),
    )
    .orderBy(asc(categories.createdAt), asc(categories.id));
  const isOther = (id: string) => Number(id.startsWith("cat_other_"));

  return rows.sort((a, b) => isOther(a.id) - isOther(b.id));
}

// These tables are joined a second time, under other names.
const purchase = alias(transactions, "purchase");
const purchaseCategory = alias(categories, "purchase_category");
const destination = alias(wallets, "destination");
const subcategory = alias(categories, "subcategory");

/**
 * The subcategory to save, once it is one of the category's and still in use.
 * `current` is the one the transaction already has, which may be hidden.
 */
function checkSubcategory(
  database: Pick<TransactionDatabase, "select">,
  id: string | null,
  categoryId: string,
  current?: string | null,
) {
  if (!id) return null;

  const found = database.select().from(categories).where(eq(categories.id, id)).get();

  if (found?.parentCategoryId !== categoryId || (found.isHidden && id !== current)) {
    throw new TransactionRuleError("Choose a subcategory again.");
  }

  return id;
}

/**
 * The wallet last used for each kind of entry, for the add form to start on.
 * Charges that installments post by themselves don't count.
 */
export function getLastUsedWallets(database: Pick<TransactionDatabase, "select"> = db) {
  const last = (type: "expense" | "income" | "transfer") =>
    database
      .select({ walletId: transactions.walletId })
      .from(transactions)
      .where(and(eq(transactions.type, type), sql`${transactions.id} not like '%\\_charge' escape '\\'`))
      .orderBy(desc(transactions.createdAt))
      .limit(1)
      .get()?.walletId ?? null;

  return { expense: last("expense"), income: last("income"), transfer: last("transfer") };
}

/** Transactions with the wallet and category names that describe them. */
function selectEntries(database: TransactionDatabase) {
  return database
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      note: transactions.note,
      walletId: transactions.walletId,
      destinationWalletId: transactions.destinationWalletId,
      date: transactions.date,
      walletName: wallets.name,
      walletType: wallets.type,
      walletArchived: wallets.isArchived,
      balanceAfter: transactions.balanceAfter,
      destinationName: destination.name,
      destinationType: destination.type,
      destinationArchived: destination.isArchived,
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      subcategoryId: transactions.subcategoryId,
      subcategoryName: subcategory.name,
      // What came back from this purchase, for its tag in lists.
      refundedAmount: sql<number>`(select coalesce(sum(r.amount), 0) from refunds r where r.purchase_transaction_id = "transactions"."id")`,
      // Set on the transactions a refund made, from the purchase it returns.
      refundId: refunds.id,
      refundWalletId: purchase.walletId,
      refundCategoryName: purchaseCategory.name,
      refundCategoryIcon: purchaseCategory.icon,
      refundCategoryColor: purchaseCategory.color,
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .leftJoin(destination, eq(transactions.destinationWalletId, destination.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(subcategory, eq(transactions.subcategoryId, subcategory.id))
    .leftJoin(
      refunds,
      or(
        eq(refunds.debtTransactionId, transactions.id),
        eq(refunds.walletTransactionId, transactions.id),
      ),
    )
    .leftJoin(purchase, eq(refunds.purchaseTransactionId, purchase.id))
    .leftJoin(purchaseCategory, eq(purchase.categoryId, purchaseCategory.id));
}

/**
 * Transactions of every type, newest first. `limit` keeps only that many, and
 * `walletId` only those that changed that wallet, incoming transfers included.
 * `since` (milliseconds) leaves out anything dated earlier.
 */
export async function listTransactions(
  { limit, walletId, since }: { limit?: number; walletId?: string; since?: number } = {},
  database: TransactionDatabase = db,
): Promise<TransactionEntry[]> {
  const query = selectEntries(database)
    .where(
      and(
        walletId
          ? or(
              eq(transactions.walletId, walletId),
              eq(transactions.destinationWalletId, walletId),
              // A refund of this wallet's purchase, wherever the money went.
              eq(purchase.walletId, walletId),
            )
          : undefined,
        since === undefined ? undefined : gte(transactions.date, since),
      ),
    )
    .orderBy(desc(transactions.date), desc(transactions.createdAt), desc(transactions.id));

  return limit ? query.limit(limit) : query;
}

/** One transaction, or `null` if it no longer exists. */
export async function getTransaction(
  id: string,
  database: TransactionDatabase = db,
): Promise<TransactionDetails | null> {
  const rows = await selectEntries(database).where(eq(transactions.id, id));

  return rows[0] ?? null;
}

/**
 * `deleteTransaction` inside a caller's database transaction, without asking
 * whether an installment uses the row. It must stay synchronous.
 */
export function removeEntry(
  tx: Pick<TransactionDatabase, "select" | "update" | "delete">,
  id: string,
) {
  const entry = tx.select().from(transactions).where(eq(transactions.id, id)).get();

  if (!entry) throw new TransactionRuleError("This transaction no longer exists.");

  const now = Date.now();

  for (const effect of balanceEffects(entry)) {
    const wallet = tx.select().from(wallets).where(eq(wallets.id, effect.walletId)).get();

    if (!wallet) throw new TransactionRuleError("Wallet not found.");
    if (wallet.isArchived) {
      throw new TransactionRuleError(`${wallet.name} is archived. Restore it first.`);
    }

    const balance = wallet.balance - effect.amount;

    if (!Number.isSafeInteger(balance)) {
      throw new TransactionRuleError("Amount is too large.");
    }
    if (wallet.type !== "credit" && balance < 0 && balance < wallet.balance) {
      throw new TransactionRuleError(
        `${wallet.name} doesn't have enough balance to remove this.`,
      );
    }
    if (wallet.type === "credit" && balance > 0 && balance > wallet.balance) {
      throw new TransactionRuleError(
        `${wallet.name} would be overpaid. Delete a card payment first.`,
      );
    }

    // A later wallet failing rolls this one back too.
    tx.update(wallets)
      .set({ balance, updatedAt: now })
      .where(eq(wallets.id, wallet.id))
      .run();
  }

  tx.delete(transactions).where(eq(transactions.id, id)).run();

  return entry;
}

/**
 * Removes a transaction of any type and puts back what it did to its wallets.
 * Refused when a wallet is archived, would go below zero, or (a card) would end
 * up overpaid.
 */
export async function deleteTransaction(
  id: string,
  database: TransactionDatabase = db,
) {
  // Synchronous on purpose, like `createEntry`.
  return database.transaction((tx) => {
    const refund = findRefundLink(tx, id);

    if (refund === "refund") {
      throw new TransactionRuleError("This is a refund. Delete it from Refunds.");
    }
    if (refund === "refunded") {
      throw new TransactionRuleError("This has refunds. Delete them first.");
    }

    const link = findInstallmentLink(tx, id);

    if (link === "payment") {
      throw new TransactionRuleError(
        "This paid an installment. Undo it from the installment's payment history.",
      );
    }
    if (link) {
      throw new TransactionRuleError("This belongs to an installment, so it can't be deleted.");
    }

    return removeEntry(tx, id);
  });
}

/**
 * The rules and writes of `createEntry`, for a caller that already has a
 * database transaction open. It must stay synchronous.
 */
export function insertEntry(
  tx: Pick<TransactionDatabase, "select" | "insert" | "update">,
  input: EntryInput,
) {
  const { id, type, amount, walletId, categoryId, date } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new TransactionRuleError("Enter an amount above zero.");
  }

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

  const subcategoryId = checkSubcategory(tx, input.subcategoryId ?? null, categoryId);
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
    subcategoryId,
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
}

/**
 * Records an expense or income and updates the wallet balance together. An
 * expense on a credit wallet lowers its balance, which raises what is owed.
 */
export async function createEntry(
  input: EntryInput,
  database: TransactionDatabase = db,
) {
  // Synchronous on purpose: the Expo SQLite driver commits as soon as the
  // callback returns.
  return database.transaction((tx) => insertEntry(tx, input));
}

/**
 * Changes a transaction and moves its wallets by the difference between what it
 * did before and what it does now, all together or not at all. Refused when a
 * wallet is archived, would go below zero, or (a card) would end up overpaid.
 */
export async function updateTransaction(
  changes: TransactionChanges,
  database: TransactionDatabase = db,
) {
  // Synchronous on purpose, like `createEntry`.
  return database.transaction((tx) => {
    const entry = tx
      .select()
      .from(transactions)
      .where(eq(transactions.id, changes.id))
      .get();

    if (!entry) throw new TransactionRuleError("This transaction no longer exists.");
    if (entry.type !== changes.type) {
      throw new TransactionRuleError("A transaction's type can't be changed.");
    }

    const findWallet = (walletId: string) => {
      const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

      if (!wallet) throw new TransactionRuleError("Wallet not found.");
      if (wallet.isArchived) {
        throw new TransactionRuleError(`${wallet.name} is archived. Restore it first.`);
      }

      return wallet;
    };

    const now = Date.now();
    const updated = { ...entry, note: changes.note.trim() || null, updatedAt: now };

    if (changes.type === "adjustment") {
      if (entry.balanceAfter === null) {
        throw new TransactionRuleError("This older adjustment can't be edited.");
      }
      if (!Number.isSafeInteger(changes.balance) || changes.balance < 0) {
        throw new TransactionRuleError("Enter a balance of zero or more.");
      }

      // Measured from what the wallet held before this adjustment.
      const difference = changes.balance - (entry.balanceAfter - entry.amount);

      if (difference === 0) {
        throw new TransactionRuleError(
          "That's the previous balance. Delete the adjustment instead.",
        );
      }

      updated.amount = difference;
      updated.balanceAfter = changes.balance;
    } else {
      if (!Number.isSafeInteger(changes.amount) || changes.amount <= 0) {
        throw new TransactionRuleError("Enter an amount above zero.");
      }

      updated.amount = changes.amount;
      updated.walletId = changes.walletId;
      updated.date = changes.date;

      const wallet = findWallet(changes.walletId);

      if (changes.type === "transfer") {
        const destination = findWallet(changes.destinationWalletId);
        const wasPayment =
          !!entry.destinationWalletId &&
          findWallet(entry.destinationWalletId).type === "credit";

        if (wallet.id === destination.id) {
          throw new TransactionRuleError("Choose two different wallets.");
        }
        if (wallet.type === "credit") {
          throw new TransactionRuleError("Money can't be moved out of a credit wallet.");
        }
        if ((destination.type === "credit") !== wasPayment) {
          throw new TransactionRuleError(
            wasPayment
              ? "A card payment has to go to a credit wallet."
              : "Transfers can't use a credit wallet.",
          );
        }

        updated.destinationWalletId = destination.id;
      } else {
        if (changes.type === "income" && wallet.type === "credit") {
          throw new TransactionRuleError("Income can't go to a credit wallet.");
        }

        const category = tx
          .select()
          .from(categories)
          .where(eq(categories.id, changes.categoryId))
          .get();

        if (!category || category.type !== changes.type) {
          throw new TransactionRuleError("Choose a category.");
        }

        const kept = category.id === entry.categoryId ? entry.subcategoryId : null;

        updated.categoryId = category.id;
        updated.subcategoryId = checkSubcategory(
          tx,
          changes.subcategoryId === undefined ? kept : changes.subcategoryId,
          category.id,
          entry.subcategoryId,
        );
      }
    }

    const refund = findRefundLink(tx, entry.id);
    if (refund === "refund") {
      throw new TransactionRuleError("This is a refund. Edit it from Refunds.");
    }
    // The refunds were checked against these.
    if (
      refund === "refunded" &&
      (updated.amount !== entry.amount ||
        updated.walletId !== entry.walletId ||
        updated.date !== entry.date)
    ) {
      throw new TransactionRuleError(
        "This has refunds, so its amount, wallet and date can't change.",
      );
    }

    // An installment was worked out from these, so only the rest can change.
    const link = findInstallmentLink(tx, entry.id);
    if (
      link &&
      (updated.amount !== entry.amount ||
        updated.walletId !== entry.walletId ||
        updated.destinationWalletId !== entry.destinationWalletId ||
        updated.date !== entry.date ||
        (link === "charge" && updated.categoryId !== entry.categoryId))
    ) {
      throw new TransactionRuleError("This belongs to an installment, so only some details can change.");
    }

    // How far each wallet moves: the new effect minus the old one.
    const moves = new Map<string, number>();

    for (const effect of balanceEffects(entry)) {
      moves.set(effect.walletId, (moves.get(effect.walletId) ?? 0) - effect.amount);
    }
    for (const effect of balanceEffects(updated)) {
      moves.set(effect.walletId, (moves.get(effect.walletId) ?? 0) + effect.amount);
    }

    for (const [walletId, move] of moves) {
      const wallet = findWallet(walletId);
      const balance = wallet.balance + move;

      if (!Number.isSafeInteger(balance)) {
        throw new TransactionRuleError("Amount is too large.");
      }
      if (wallet.type !== "credit" && balance < 0 && move < 0) {
        throw new TransactionRuleError(
          `${wallet.name} doesn't have enough balance for this change.`,
        );
      }
      if (wallet.type === "credit" && balance > 0 && move > 0) {
        throw new TransactionRuleError(`${wallet.name} would be overpaid.`);
      }
      if (move === 0) continue;

      // A later wallet failing rolls this one back too.
      tx.update(wallets)
        .set({ balance, updatedAt: now })
        .where(eq(wallets.id, walletId))
        .run();
    }

    // A larger card payment mustn't reach installments that aren't billed yet.
    if (
      changes.type === "transfer" &&
      changes.amount > entry.amount &&
      hasPlans(tx, changes.destinationWalletId)
    ) {
      const card = findWallet(changes.destinationWalletId);
      const today = new Date(now).setHours(0, 0, 0, 0);

      if (card.type === "credit" && -card.balance < getUnbilledPrincipal(card.id, today, tx)) {
        throw new TransactionRuleError("That pays installments that aren't billed yet.");
      }
    }

    tx.update(transactions).set(updated).where(eq(transactions.id, entry.id)).run();

    return updated;
  });
}
