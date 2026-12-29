import { eq, isNotNull, sql } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "../../../db/client";
import {
  budgets,
  categories,
  goalContributions,
  goals,
  transactions,
  wallets,
} from "../../../db/schema";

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

/**
 * Swaps everything in `target` for what `source` holds, all or nothing. Both
 * must have today's schema.
 */
export function replaceData(source: DataDatabase, target: DataDatabase = db) {
  const walletRows = source.select().from(wallets).all();
  const categoryRows = source.select().from(categories).all();
  const transactionRows = source.select().from(transactions).all();
  const budgetRows = source.select().from(budgets).all();
  const goalRows = source.select().from(goals).all();
  const contributionRows = source.select().from(goalContributions).all();

  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  target.transaction((tx) => {
    clear(tx, { keepBuiltIn: false });
    insertAll(tx, wallets, walletRows);
    // Parents before their subcategories.
    insertAll(tx, categories, categoryRows.filter((row) => !row.parentCategoryId));
    insertAll(tx, categories, categoryRows.filter((row) => row.parentCategoryId));
    insertAll(tx, transactions, transactionRows);
    insertAll(tx, budgets, budgetRows);
    insertAll(tx, goals, goalRows);
    insertAll(tx, goalContributions, contributionRows);
  });
}
