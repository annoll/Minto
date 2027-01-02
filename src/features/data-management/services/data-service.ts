import { eq, isNotNull, sql } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "../../../db/client";
import {
  budgets,
  categories,
  goalContributions,
  goals,
  installmentItems,
  installmentPayments,
  installmentPlans,
  refundItems,
  refunds,
  transactions,
  wallets,
} from "../../../db/schema";
import type { BackupData } from "../utils/backup-json";

type DataDatabase = typeof db;

export type DataSummary = {
  wallets: number;
  transactions: number;
  budgets: number;
  goals: number;
  /** Categories and subcategories the user added. */
  categories: number;
  /** Milliseconds, or null without any transaction. */
  latest: number | null;
};

/** How much the user has recorded. */
export function getDataSummary(database: DataDatabase = db): DataSummary {
  const [row] = database.all<DataSummary>(sql`
    SELECT
      (SELECT COUNT(*) FROM wallets) AS wallets,
      (SELECT COUNT(*) FROM transactions) AS transactions,
      (SELECT COUNT(*) FROM budgets) AS budgets,
      (SELECT COUNT(*) FROM goals) AS goals,
      (SELECT COUNT(*) FROM categories WHERE is_default = 0) AS categories,
      (SELECT MAX(date) FROM transactions) AS latest
  `);

  return row;
}

type Writer = Pick<DataDatabase, "insert" | "delete">;

/** Rows per insert, well within SQLite's limit of bound values. */
const CHUNK = 100;

/** In the order that never leaves a row pointing at a deleted one. */
function clear(tx: Writer, { keepBuiltIn }: { keepBuiltIn: boolean }) {
  tx.delete(refundItems).run();
  tx.delete(refunds).run();
  tx.delete(installmentPayments).run();
  tx.delete(installmentItems).run();
  tx.delete(installmentPlans).run();
  tx.delete(goalContributions).run();
  tx.delete(goals).run();
  tx.delete(budgets).run();
  tx.delete(transactions).run();
  tx.delete(categories).where(isNotNull(categories.parentCategoryId)).run();
  tx.delete(categories)
    .where(keepBuiltIn ? eq(categories.isDefault, false) : undefined)
    .run();
  tx.delete(wallets).run();
}

/**
 * Removes everything the user recorded, all or nothing. The built-in categories
 * stay.
 */
export async function deleteFinancialData(database: DataDatabase = db) {
  // Overwrites what is deleted, so it can't be read back from the file.
  database.all(sql`PRAGMA secure_delete = ON`);
  database.transaction((tx) => clear(tx, { keepBuiltIn: true }));
}

function insertAll<Table extends SQLiteTable>(
  tx: Writer,
  table: Table,
  rows: Table["$inferInsert"][],
) {
  for (let start = 0; start < rows.length; start += CHUNK) {
    tx.insert(table).values(rows.slice(start, start + CHUNK)).run();
  }
}

/** Every row, for a backup. */
export function readData(database: DataDatabase = db): BackupData {
  return {
    wallets: database.select().from(wallets).all(),
    categories: database.select().from(categories).all(),
    transactions: database.select().from(transactions).all(),
    budgets: database.select().from(budgets).all(),
    goals: database.select().from(goals).all(),
    goalContributions: database.select().from(goalContributions).all(),
    installmentPlans: database.select().from(installmentPlans).all(),
    installmentItems: database.select().from(installmentItems).all(),
    installmentPayments: database.select().from(installmentPayments).all(),
    refunds: database.select().from(refunds).all(),
    refundItems: database.select().from(refundItems).all(),
  };
}

/**
 * Swaps everything in `target` for `data`, all or nothing. A row that breaks a
 * rule, or points at one that isn't there, leaves `target` as it was.
 */
export function replaceData(data: BackupData, target: DataDatabase = db) {
  // Parents before their subcategories.
  const parents = data.categories.filter((row) => !row.parentCategoryId);
  const children = data.categories.filter((row) => row.parentCategoryId);

  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  target.transaction((tx) => {
    clear(tx, { keepBuiltIn: false });
    insertAll(tx, wallets, data.wallets);
    insertAll(tx, categories, parents);
    insertAll(tx, categories, children);
    insertAll(tx, transactions, data.transactions);
    insertAll(tx, budgets, data.budgets);
    insertAll(tx, goals, data.goals);
    insertAll(tx, goalContributions, data.goalContributions);
    insertAll(tx, installmentPlans, data.installmentPlans);
    insertAll(tx, installmentItems, data.installmentItems);
    insertAll(tx, installmentPayments, data.installmentPayments);
    insertAll(tx, refunds, data.refunds);
    insertAll(tx, refundItems, data.refundItems);

    if (tx.all(sql`PRAGMA foreign_key_check`).length) {
      throw new Error("The data points at records that aren't there.");
    }
  });
}
