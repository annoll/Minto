import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { installmentPlans } from "./installment-plans";
import { transactions } from "./transactions";

/** One scheduled part of a plan. Whether it is paid comes from its payments. */
export const installmentItems = sqliteTable(
  "installment_items",
  {
    id: text("id").primaryKey().notNull(),
    planId: text("plan_id")
      .notNull()
      .references(() => installmentPlans.id, { onDelete: "restrict" }),
    number: integer("number").notNull(),

    billingDate: integer("billing_date").notNull(),
    dueDate: integer("due_date"),

    principalAmount: integer("principal_amount").notNull(),
    // Planned. It is owed, and an expense, only once billed.
    interestAmount: integer("interest_amount").notNull().default(0),
    feeAmount: integer("fee_amount").notNull().default(0),
    // What the provider will not collect, as on an early settlement.
    waivedAmount: integer("waived_amount").notNull().default(0),
    // Taken off by refunds: principal returned, and the interest it no longer earns.
    refundedPrincipal: integer("refunded_principal").notNull().default(0),
    refundedInterest: integer("refunded_interest").notNull().default(0),

    // The Fees & Interest expense, once posted.
    chargeTransactionId: text("charge_transaction_id").references(() => transactions.id, {
      onDelete: "restrict",
    }),

    // The dates a settlement or cancellation replaced, to put back if undone.
    originalBillingDate: integer("original_billing_date"),
    originalDueDate: integer("original_due_date"),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check(
      "installment_items_amounts_valid",
      sql`${table.number} > 0
        AND ${table.principalAmount} >= 0
        AND ${table.interestAmount} >= 0
        AND ${table.feeAmount} >= 0
        AND ${table.principalAmount} + ${table.interestAmount} + ${table.feeAmount} > 0
        AND ${table.waivedAmount} >= 0
        AND ${table.waivedAmount} <= ${table.principalAmount} + ${table.interestAmount} + ${table.feeAmount}`,
    ),
    uniqueIndex("installment_items_plan_number_idx").on(table.planId, table.number),
    index("installment_items_billing_idx").on(table.billingDate),
    uniqueIndex("installment_items_charge_idx").on(table.chargeTransactionId),
  ],
);
