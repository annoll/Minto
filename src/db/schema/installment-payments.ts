import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { installmentItems } from "./installment-items";
import { transactions } from "./transactions";

/**
 * How much of a card payment went to one item. The funding wallet and the date
 * are the transfer's own.
 */
export const installmentPayments = sqliteTable(
  "installment_payments",
  {
    id: text("id").primaryKey().notNull(),
    itemId: text("item_id")
      .notNull()
      .references(() => installmentItems.id, { onDelete: "restrict" }),
    transactionId: text("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("installment_payments_amount_positive", sql`${table.amount} > 0`),
    uniqueIndex("installment_payments_item_transaction_idx").on(table.itemId, table.transactionId),
    index("installment_payments_transaction_idx").on(table.transactionId),
  ],
);
