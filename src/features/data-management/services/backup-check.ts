/**
 * Decides whether a database is a Minto backup that is safe to restore. It only
 * reads and upgrades the database given to it, never the app's own.
 */
import { getTableColumns, getTableName, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import * as schema from "../../../db/schema";
import type { db } from "../../../db/client";
import { getDataSummary, type DataSummary } from "./data-service";

type BackupDatabase = typeof db;

export type Migrations = Parameters<typeof migrate>[1];

/** Why a file can't be restored. The message can be shown to the user. */
export class BackupError extends Error {
  name = "BackupError";
}

const NOT_A_BACKUP = "This file isn't a Minto backup.";
const DAMAGED = "This backup is damaged and can't be restored.";

const TABLES = [
  schema.wallets,
  schema.categories,
  schema.transactions,
  schema.budgets,
  schema.goals,
  schema.goalContributions,
];

/** Checks a backup as it was saved, and counts what is in it. */
export function inspectBackup(
  database: BackupDatabase,
  { journal }: Migrations,
): DataSummary {
  const query = <T>(text: string) => database.all<T>(sql.raw(text));

  const [integrity] = query<{ integrity_check: string }>("PRAGMA integrity_check");
  if (integrity?.integrity_check !== "ok") throw new BackupError(DAMAGED);

  const objects = query<{ type: string; name: string }>(
    "SELECT type, name FROM sqlite_master",
  );
  const names = new Set(objects.map((object) => object.name));
  const expected = ["__drizzle_migrations", ...TABLES.map((table) => getTableName(table))];

  // Minto has no triggers or views. One in a file could change data later.
  if (
    objects.some(({ type }) => type !== "table" && type !== "index") ||
    expected.some((name) => !names.has(name))
  ) {
    throw new BackupError(NOT_A_BACKUP);
  }

  const applied = query<{ created_at: number }>(
    "SELECT created_at FROM __drizzle_migrations ORDER BY created_at",
  ).map((row) => Number(row.created_at));
  const known = journal.entries.map((entry) => entry.when);

  if (!applied.length) throw new BackupError(NOT_A_BACKUP);
  if (applied[applied.length - 1] > known[known.length - 1]) {
    throw new BackupError("This backup is from a newer Minto. Update the app first.");
  }
  if (applied.some((when, index) => when !== known[index])) {
    throw new BackupError(NOT_A_BACKUP);
  }

  return getDataSummary(database);
}

/** Brings an inspected backup up to today's schema and checks the result. */
export async function upgradeBackup(database: BackupDatabase, migrations: Migrations) {
  await migrate(database, migrations);

  for (const table of TABLES) {
    const columns = new Set(
      database
        .all<{ name: string }>(sql.raw(`PRAGMA table_info(${getTableName(table)})`))
        .map((column) => column.name),
    );

    if (Object.values(getTableColumns(table)).some((column) => !columns.has(column.name))) {
      throw new BackupError(NOT_A_BACKUP);
    }
  }

  if (database.all(sql.raw("PRAGMA foreign_key_check")).length) {
    throw new BackupError(DAMAGED);
  }
}
