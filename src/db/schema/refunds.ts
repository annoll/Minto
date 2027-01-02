import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { installmentItems } from "./installment-items";
import { transactions } from "./transactions";
import { wallets } from "./wallets";

/**
 * Money given back for an expense, which stays as it was recorded. The balances
 * move through adjustment transactions, never income. Spending counts the
 * refund against the purchase's category, on the refund's own date.
 */
export const refunds = sqliteTable(
  "refunds",
  {
    id: text("id").primaryKey().notNull(),
    purchaseTransactionId: text("purchase_transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "restrict" }),
    /** Integer centavos. The whole refund. */
    amount: integer("amount").notNull(),
    /** Chosen by the user. It gets what no debt or obligation takes. */
    destinationWalletId: text("destination_wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    date: integer("date").notNull(),
    note: text("note"),
    // Lowers what is owed on the purchase's credit wallet.
    debtTransactionId: text("debt_transaction_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),
    // What went to the destination wallet.
    walletTransactionId: text("wallet_transaction_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("refunds_amount_positive", sql`${table.amount} > 0`),
    index("refunds_purchase_idx").on(table.purchaseTransactionId),
    index("refunds_date_idx").on(table.date),
    index("refunds_debt_idx").on(table.debtTransactionId),
    index("refunds_wallet_tx_idx").on(table.walletTransactionId),
  ],
);

/** How much of an installment item's principal one refund took off. */
export const refundItems = sqliteTable(
  "refund_items",
  {
    id: text("id").primaryKey().notNull(),
    refundId: text("refund_id")
      .notNull()
      .references(() => refunds.id, { onDelete: "restrict" }),
    itemId: text("item_id")
      .notNull()
      .references(() => installmentItems.id, { onDelete: "restrict" }),
    principalAmount: integer("principal_amount").notNull(),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("refund_items_amount_positive", sql`${table.principalAmount} > 0`),
    uniqueIndex("refund_items_refund_item_idx").on(table.refundId, table.itemId),
    index("refund_items_item_idx").on(table.itemId),
  ],
);
