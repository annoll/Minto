import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { openDatabaseAsync } from "expo-sqlite";
import migrations from "../../../../drizzle/migrations";
import { createDatabase } from "../../../db/client";
import {
  BackupError,
  DAMAGED,
  buildBackupJson,
  parseBackupJson,
  summarizeBackup,
  type BackupData,
  type BackupPreferences,
} from "../utils/backup-json";
import { readData, replaceData, type DataSummary } from "./data-service";

/** The whole database and the given settings as JSON text. */
export function createJsonBackup(preferences: BackupPreferences) {
  return buildBackupJson(readData(), Date.now(), preferences);
}

/** Writes the rows to an empty database first, so bad ones are caught early. */
async function tryRestore(data: BackupData) {
  const memory = await openDatabaseAsync(":memory:", { useNewConnection: true });

  try {
    const scratch = createDatabase(memory);
    await migrate(scratch, migrations);
    replaceData(data, scratch);
  } catch (reason) {
    console.warn("Checking a backup failed", reason);
    throw new BackupError(DAMAGED);
  } finally {
    await memory.closeAsync();
  }
}

/** A backup file, checked and ready to replace the data. */
export type OpenBackup = {
  summary: DataSummary;
  /** Empty for a file made before settings were saved. */
  preferences: BackupPreferences;
  /** Replaces all data with the backup's. The app's data stays as it was on failure. */
  restore: () => void;
};

export async function openJsonBackup(text: string): Promise<OpenBackup> {
  const { data, preferences } = parseBackupJson(text);
  await tryRestore(data);

  return {
    summary: summarizeBackup(data),
    preferences,
    restore: () => replaceData(data),
  };
}
