/** Refunds as the screens, budgets and statements read them. */
import { and, desc, eq, gte, lte, or } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db } from "../../../db/client";
import { categories, refundItems, refunds, transactions, wallets } from "../../../db/schema";
import { getRefundStatus } from "../utils/refund-math";

type Reader = Pick<typeof db, "select">;

const destination = alias(wallets, "refund_destination");

function selectRefunds(database: Reader, purchaseId?: string) {
  return database
    .select({
      refund: refunds,
      purchase: transactions,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      walletName: wallets.name,
      destinationName: destination.name,
    })
    .from(refunds)
    .innerJoin(transactions, eq(refunds.purchaseTransactionId, transactions.id))
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .innerJoin(destination, eq(refunds.destinationWalletId, destination.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(purchaseId ? eq(refunds.purchaseTransactionId, purchaseId) : undefined)
    .orderBy(desc(refunds.date), desc(refunds.createdAt))
    .all();
}

/** Every refund, newest first, with its purchase's status. */
export function listRefunds(database: Reader = db) {
  const rows = selectRefunds(database);
  const totals = new Map<string, number>();
  for (const { refund } of rows) {
    totals.set(
      refund.purchaseTransactionId,
      (totals.get(refund.purchaseTransactionId) ?? 0) + refund.amount,
    );
  }

  return {
    total: rows.reduce((total, row) => total + row.refund.amount, 0),
    refunds: rows.map((row) => ({
      ...row,
      status: getRefundStatus(row.purchase.amount, totals.get(row.purchase.id)!),
    })),
  };
}

export type RefundRow = ReturnType<typeof listRefunds>["refunds"][number];

export function getRefund(id: string, database: Reader = db) {
  return database.select().from(refunds).where(eq(refunds.id, id)).get() ?? null;
}

/** How much of one expense was refunded. */
export function getPurchaseRefunds(purchaseId: string, database: Reader = db) {
  const rows = selectRefunds(database, purchaseId);

  return { refunded: rows.reduce((total, row) => total + row.refund.amount, 0), rows };
}

/** Expenses with something left to refund, newest first. */
export function listRefundablePurchases(database: Reader = db) {
  const refunded = new Map<string, number>();
  for (const row of database.select().from(refunds).all()) {
    refunded.set(
      row.purchaseTransactionId,
      (refunded.get(row.purchaseTransactionId) ?? 0) + row.amount,
    );
  }

  return database
    .select({
      entry: transactions,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      walletName: wallets.name,
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(transactions.type, "expense"))
    .orderBy(desc(transactions.date), desc(transactions.createdAt))
    .all()
    .map((row) => ({ ...row, remaining: row.entry.amount - (refunded.get(row.entry.id) ?? 0) }))
    .filter((row) => row.remaining > 0);
}

export type RefundablePurchase = ReturnType<typeof listRefundablePurchases>[number];

/** Refunds in a span of time, as spending taken back from their categories. */
export function listRefundSpending(start: number, end: number, database: Reader = db) {
  return database
    .select({
      categoryId: transactions.categoryId,
      amount: refunds.amount,
      date: refunds.date,
    })
    .from(refunds)
    .innerJoin(transactions, eq(refunds.purchaseTransactionId, transactions.id))
    .where(and(gte(refunds.date, start), lte(refunds.date, end)))
    .all()
    .map((row) => ({ ...row, amount: -row.amount }));
}

/** All that was refunded of one wallet's purchases. */
export function getRefundedFromWallet(walletId: string, database: Reader = db) {
  return database
    .select({ amount: refunds.amount })
    .from(refunds)
    .innerJoin(transactions, eq(refunds.purchaseTransactionId, transactions.id))
    .where(eq(transactions.walletId, walletId))
    .all()
    .reduce((total, row) => total + row.amount, 0);
}

/**
 * Refunds that lower a card's statement, as negative amounts on their dates.
 * What came off an installment already lowers its items, so it is left out.
 */
export function listStatementCredits(walletId: string, database: Reader = db) {
  const planned = new Set(
    database.select({ id: refundItems.refundId }).from(refundItems).all().map((row) => row.id),
  );

  return database
    .select({ refundId: refunds.id, entry: transactions })
    .from(refunds)
    .innerJoin(
      transactions,
      or(
        eq(refunds.debtTransactionId, transactions.id),
        eq(refunds.walletTransactionId, transactions.id),
      ),
    )
    .where(eq(transactions.walletId, walletId))
    .all()
    .filter(({ refundId, entry }) => entry.id.endsWith("_wallet") || !planned.has(refundId))
    .map(({ entry }) => ({ date: entry.date, amount: -entry.amount }));
}
