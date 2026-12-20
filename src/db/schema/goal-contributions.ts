import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { goals } from "./goals";
import { wallets } from "./wallets";

export const goalContributions = sqliteTable(
  "goal_contributions",
  {
    id: text("id").primaryKey().notNull(),

    goalId: text("goal_id")
      .notNull()
      .references(() => goals.id),

    walletId: text("wallet_id")
      .references(() => wallets.id),

    type: text("type", {
      enum: ["contribution", "withdrawal"],
    }).notNull(),

    amount: integer("amount").notNull(),

    date: integer("date").notNull(),
    note: text("note"),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check(
      "goal_contributions_amount_positive",
      sql`${table.amount} > 0`,
    ),
    index("goal_contributions_goal_date_idx").on(
      table.goalId,
      table.date,
    ),
    index("goal_contributions_wallet_idx").on(table.walletId),
  ],
);
