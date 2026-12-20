import { drizzle } from "drizzle-orm/expo-sqlite";
import {
  openDatabaseSync,
  type SQLiteDatabase,
} from "expo-sqlite";
import * as schema from "./schema";

export function createDatabase(expoDb: SQLiteDatabase) {
  return drizzle(expoDb, { schema });
}

export const expoDb = openDatabaseSync("minto.db");

export const db = createDatabase(expoDb);
