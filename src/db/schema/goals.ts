import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const goals = sqliteTable(
  "goals",
  {
    id: text("id").primaryKey().notNull(),
    name: text("name").notNull(),
    targetAmount: integer("target_amount").notNull(),
    targetDate: integer("target_date"),
    icon: text("icon").notNull(),
    color: text("color").notNull(),
    /** Money added comes out of this wallet. No foreign key: a wallet with entries can't be deleted. */
    walletId: text("wallet_id"),

    status: text("status", {
      enum: ["active", "completed", "archived"],
    }).notNull().default("active"),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("goals_target_positive", sql`${table.targetAmount} > 0`),
    index("goals_status_idx").on(table.status),
  ],
);
