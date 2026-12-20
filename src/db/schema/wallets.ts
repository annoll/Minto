import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const wallets = sqliteTable(
  "wallets",
  {
    id: text("id").primaryKey().notNull(),
    name: text("name").notNull(),

    type: text("type", {
      enum: ["cash", "debit", "credit", "ewallet", "savings"],
    }).notNull(),

    startingBalance: integer("starting_balance").notNull().default(0),
    balance: integer("balance").notNull().default(0),

    isArchived: integer("is_archived", { mode: "boolean" })
      .notNull()
      .default(false),

    styleColor: text("style_color"),
    styleIcon: text("style_icon"),
    styleBrand: text("style_brand"),

    creditSubtype: text("credit_subtype", {
      enum: ["credit_card", "bnpl"],
    }),

    creditLimit: integer("credit_limit"),
    billingDay: integer("billing_day"),
    dueDay: integer("due_day"),

    currency: text("currency").notNull().default("PHP"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check(
      "wallets_credit_fields_valid",
      sql`(
        (${table.type} = 'credit'
          AND ${table.creditSubtype} IS NOT NULL)
        OR
        (${table.type} != 'credit'
          AND ${table.creditSubtype} IS NULL
          AND ${table.creditLimit} IS NULL
          AND ${table.billingDay} IS NULL
          AND ${table.dueDay} IS NULL)
      )`,
    ),
    check(
      "wallets_credit_limit_positive",
      sql`${table.creditLimit} IS NULL OR ${table.creditLimit} > 0`,
    ),
    check(
      "wallets_billing_day_valid",
      sql`${table.billingDay} IS NULL OR ${table.billingDay} BETWEEN 1 AND 31`,
    ),
    check(
      "wallets_due_day_valid",
      sql`${table.dueDay} IS NULL OR ${table.dueDay} BETWEEN 1 AND 31`,
    ),
    index("wallets_archive_idx").on(table.isArchived),
  ],
);
