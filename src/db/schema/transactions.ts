import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { wallets } from "./wallets";
import { categories } from "./categories";

export const transactions = sqliteTable(
  "transactions",
  {
    id: text("id").primaryKey().notNull(),

    type: text("type", {
      enum: ["income", "expense", "transfer"],
    }).notNull(),

    amount: integer("amount").notNull(),

    walletId: text("wallet_id")
      .notNull()
      .references(() => wallets.id),

    destinationWalletId: text("destination_wallet_id")
      .references(() => wallets.id),

    categoryId: text("category_id")
      .references(() => categories.id),

    subcategoryId: text("subcategory_id")
      .references(() => categories.id),

    note: text("note"),
    date: integer("date").notNull(),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("transactions_amount_positive", sql`${table.amount} > 0`),

    check(
      "transactions_valid_destination",
      sql`(
        (${table.type} = 'transfer'
          AND ${table.destinationWalletId} IS NOT NULL
          AND ${table.destinationWalletId} != ${table.walletId})
        OR
        (${table.type} != 'transfer'
          AND ${table.destinationWalletId} IS NULL)
      )`,
    ),

    check(
      "transactions_valid_category",
      sql`(
        (${table.type} = 'transfer'
          AND ${table.categoryId} IS NULL
          AND ${table.subcategoryId} IS NULL)
        OR
        (${table.type} IN ('income', 'expense')
          AND ${table.categoryId} IS NOT NULL)
      )`,
    ),

    index("transactions_wallet_date_idx").on(table.walletId, table.date),
    index("transactions_destination_wallet_idx").on(table.destinationWalletId),
    index("transactions_category_idx").on(table.categoryId),
    index("transactions_subcategory_idx").on(table.subcategoryId),
  ],
);
