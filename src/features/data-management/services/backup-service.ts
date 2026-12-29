import { deserializeDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import migrations from "../../../../drizzle/migrations";
import { createDatabase, expoDb } from "../../../db/client";
import { BackupError, inspectBackup, upgradeBackup } from "./backup-check";
import { replaceData, type DataSummary } from "./data-service";

/** Every SQLite file starts with these bytes. */
const SQLITE_HEADER = "SQLite format 3\u0000";

/** The whole database as the bytes of an SQLite file. */
export function createBackup() {
  return expoDb.serializeAsync();
}

/** A backup file held in memory, checked and ready to replace the data. */
export type OpenBackup = {
  summary: DataSummary;
  /** Replaces all data with the backup's. The app's data stays as it was on failure. */
  restore: () => Promise<void>;
  close: () => Promise<void>;
};

export async function openBackup(bytes: Uint8Array): Promise<OpenBackup> {
  const header = String.fromCharCode(...bytes.subarray(0, SQLITE_HEADER.length));

  if (header !== SQLITE_HEADER) throw new BackupError("This file isn't a Minto backup.");

  let memory: SQLiteDatabase | undefined;

  try {
    memory = await deserializeDatabaseAsync(bytes);
    const source = memory;
    const database = createDatabase(source);
    const summary = inspectBackup(database, migrations);

    return {
      summary,
      async restore() {
        // Upgraded and checked first, so the app's data is only touched by a
        // copy that is known to work.
        await upgradeBackup(database, migrations);
        // Rows are copied rather than the file, which SQLite refuses while the
        // app still has a query open.
        replaceData(database);
      },
      close: () => source.closeAsync(),
    };
  } catch (reason) {
    await memory?.closeAsync();
    if (!(reason instanceof BackupError)) console.warn("Reading a backup failed", reason);
    throw reason instanceof BackupError
      ? reason
      : new BackupError("This backup is damaged and can't be read.");
  }
}
