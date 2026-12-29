/**
 * A real in-memory SQLite database behind Drizzle's Expo driver, built from
 * the app's own migrations. `node:sqlite` stands in for `expo-sqlite`, so SQL,
 * constraints and transactions behave as they do in the app.
 */
import { drizzle } from "drizzle-orm/expo-sqlite/driver";
import * as schema from "../schema";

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

const { readFileSync } = require("node:fs") as {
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

/** The app's migrations in the shape the Drizzle migrator takes. */
export function readMigrations(upTo = Infinity) {
  const folder = join(__dirname, "../../../drizzle");
  const journal = JSON.parse(
    readFileSync(join(folder, "meta/_journal.json"), "utf8"),
  ) as { entries: { idx: number; when: number; tag: string; breakpoints: boolean }[] };
  const entries = journal.entries.filter((entry) => entry.idx <= upTo);
  const migrations = Object.fromEntries(
    entries.map((entry) => [
      `m${String(entry.idx).padStart(4, "0")}`,
      readFileSync(join(folder, `${entry.tag}.sql`), "utf8"),
    ]),
  );

  return { journal: { ...journal, entries }, migrations };
}

/** `migrated: false` gives an empty database, to test the migrations themselves. */
export function createSqliteDatabase({ migrated = true } = {}) {
  // Like the SQLite in the app, accept the double-quoted names in the migrations.
  const connection = new sqlite!.DatabaseSync(":memory:", {
    enableDoubleQuotedStringLiterals: true,
  });
  if (migrated) {
    for (const query of Object.values(readMigrations().migrations)) {
      for (const statement of query.split("--> statement-breakpoint")) {
        connection.exec(statement);
      }
    }
  }

  // The small part of the expo-sqlite client that Drizzle calls.
  const client = {
    prepareSync: (query: string) => ({
      executeSync(params: any[]) {
        const statement = connection.prepare(query);

        if (/^\s*(select|pragma)/i.test(query)) {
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
