import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { transactions } from "./transactions";
import { wallets } from "./wallets";

/**
 * A purchase, or an older debt, paid in parts on a Credit Card or PayLater
 * wallet. Nothing is cascaded: services delete payments, then items, then the
 * plan.
 */
export const installmentPlans = sqliteTable(
  "installment_plans",
  {
    id: text("id").primaryKey().notNull(),
    walletId: text("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    name: text("name").notNull(),

    // "new" has a purchase expense; "existing" was typed in from an older debt.
    origin: text("origin", { enum: ["new", "existing"] }).notNull(),
    purchaseTransactionId: text("purchase_transaction_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),
    // Adds an existing debt to the card, when its used credit didn't have it.
    openingAdjustmentId: text("opening_adjustment_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),
    upfrontFeeTransactionId: text("upfront_fee_transaction_id").references(
      () => transactions.id,
      { onDelete: "restrict" },
    ),

    /** Integer centavos. For an existing debt, what was left when it was added. */
    principalAmount: integer("principal_amount").notNull(),
    totalMonths: integer("total_months").notNull(),

    interestType: text("interest_type", { enum: ["none", "fixed", "rate"] })
      .notNull()
      .default("none"),
    // Centavos when fixed, basis points (1% = 100) when a rate.
    interestValue: integer("interest_value").notNull().default(0),
    rateBasis: text("rate_basis", { enum: ["monthly", "annual"] }),
    processingFee: integer("processing_fee").notNull().default(0),

    scheduleType: text("schedule_type", { enum: ["equal", "custom"] }).notNull(),
    // On the card's statement, or on dates of its own.
    billingMode: text("billing_mode", { enum: ["statement", "own_dates"] }).notNull(),

    // Early settlement, with the amount that was really paid.
    settledAt: integer("settled_at"),
    settlementAmount: integer("settlement_amount"),
    settlementTransactionId: text("settlement_transaction_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),
    settlementFeeTransactionId: text("settlement_fee_transaction_id").references(
      () => transactions.id,
      { onDelete: "restrict" },
    ),
    // Takes off debt the provider forgave.
    settlementAdjustmentId: text("settlement_adjustment_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),

    // Set with `settledAt` when the plan was cancelled instead of paid off.
    cancelledAt: integer("cancelled_at"),
    // The down payment recorded with a new purchase. No foreign key: a column
    // added later would need the whole table rebuilt to get one.
    downPaymentTransactionId: text("down_payment_transaction_id"),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check(
      "installment_plans_origin_valid",
      sql`(
        (${table.origin} = 'new'
          AND ${table.purchaseTransactionId} IS NOT NULL
          AND ${table.openingAdjustmentId} IS NULL)
        OR
        (${table.origin} = 'existing' AND ${table.purchaseTransactionId} IS NULL)
      )`,
    ),
    check(
      "installment_plans_amounts_valid",
      sql`${table.principalAmount} > 0 AND ${table.totalMonths} > 0 AND ${table.processingFee} >= 0`,
    ),
    check(
      "installment_plans_interest_valid",
      sql`(
        (${table.interestType} = 'none' AND ${table.interestValue} = 0 AND ${table.rateBasis} IS NULL)
        OR
        (${table.interestType} = 'fixed' AND ${table.interestValue} >= 0 AND ${table.rateBasis} IS NULL)
        OR
        (${table.interestType} = 'rate' AND ${table.interestValue} >= 0 AND ${table.rateBasis} IS NOT NULL)
      )`,
    ),
    check(
      "installment_plans_settlement_valid",
      sql`(
        (${table.settledAt} IS NOT NULL
          AND ${table.settlementAmount} IS NOT NULL
          AND ${table.settlementAmount} >= 0)
        OR
        (${table.settledAt} IS NULL
          AND ${table.settlementAmount} IS NULL
          AND ${table.settlementTransactionId} IS NULL
          AND ${table.settlementFeeTransactionId} IS NULL
          AND ${table.settlementAdjustmentId} IS NULL)
      )`,
    ),
    index("installment_plans_wallet_idx").on(table.walletId),
    uniqueIndex("installment_plans_purchase_idx").on(table.purchaseTransactionId),
    index("installment_plans_opening_idx").on(table.openingAdjustmentId),
    index("installment_plans_upfront_fee_idx").on(table.upfrontFeeTransactionId),
    index("installment_plans_settlement_idx").on(table.settlementTransactionId),
    index("installment_plans_settlement_fee_idx").on(table.settlementFeeTransactionId),
    index("installment_plans_settlement_adjustment_idx").on(table.settlementAdjustmentId),
  ],
);
