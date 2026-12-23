/**
 * A real in-memory SQLite database behind Drizzle's Expo driver, built from
 * the app's own migrations. `node:sqlite` stands in for `expo-sqlite`, so SQL,
 * constraints and transactions behave as they do in the app.
 */
import { drizzle } from "drizzle-orm/expo-sqlite/driver";
import * as schema from "../../../../db/schema";

// The app has no Node type definitions, so the few calls used are typed here.
type Statement = {
  all: (...params: unknown[]) => unknown[];
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number };
  setReturnArrays: (enabled: boolean) => void;
};
type Sqlite = {
  DatabaseSync: new (
    path: string,
    options: { enableDoubleQuotedStringLiterals: boolean },
  ) => { exec: (sql: string) => void; prepare: (sql: string) => Statement };
};
declare const __dirname: string;

const { readdirSync, readFileSync } = require("node:fs") as {
  readdirSync: (folder: string) => string[];
  readFileSync: (file: string, encoding: "utf8") => string;
};
const { join } = require("node:path") as { join: (...parts: string[]) => string };

function loadSqlite(): Sqlite | null {
  try {
    return require("node:sqlite");
  } catch {
    return null;
  }
}

/** `node:sqlite` needs Node 22.13 or newer. */
export const sqlite = loadSqlite();

export function createSqliteDatabase() {
  // Like the SQLite in the app, accept the double-quoted names in the migrations.
  const connection = new sqlite!.DatabaseSync(":memory:", {
    enableDoubleQuotedStringLiterals: true,
  });
  const folder = join(__dirname, "../../../../../drizzle");

  for (const file of readdirSync(folder).filter((name) => name.endsWith(".sql")).sort()) {
    for (const statement of readFileSync(join(folder, file), "utf8").split(
      "--> statement-breakpoint",
    )) {
      connection.exec(statement);
    }
  }

  // The small part of the expo-sqlite client that Drizzle calls.
  const client = {
    prepareSync: (query: string) => ({
      executeSync(params: any[]) {
        const statement = connection.prepare(query);

        if (/^\s*select/i.test(query)) {
          const rows = statement.all(...params);
          return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
        }

        const { changes, lastInsertRowid } = statement.run(...params);
        return { changes, lastInsertRowId: lastInsertRowid, getAllSync: () => [] };
      },
      executeForRawResultSync(params: any[]) {
        const statement = connection.prepare(query);
        statement.setReturnArrays(true);
        const rows = statement.all(...params);
        return { getAllSync: () => rows };
      },
    }),
  };

  return drizzle(client as any, { schema });
}
