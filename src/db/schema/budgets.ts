import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { categories } from "./categories";

export const budgets = sqliteTable(
  "budgets",
  {
    id: text("id").primaryKey().notNull(),

    categoryId: text("category_id").references(() => categories.id),
    subcategoryId: text("subcategory_id").references(() => categories.id),

    amount: integer("amount").notNull(),

    period: text("period", {
      enum: ["weekly", "monthly", "yearly"],
    }).notNull(),

    startDate: integer("start_date").notNull(),
    endDate: integer("end_date").notNull(),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("budgets_amount_positive", sql`${table.amount} > 0`),
    check("budgets_valid_date_range", sql`${table.endDate} >= ${table.startDate}`),
    check(
      "budgets_valid_subcategory",
      sql`${table.subcategoryId} IS NULL OR ${table.categoryId} IS NOT NULL`,
    ),
    index("budgets_period_dates_idx").on(
      table.period,
      table.startDate,
      table.endDate,
    ),
    index("budgets_category_period_idx").on(
      table.categoryId,
      table.period,
    ),
    index("budgets_subcategory_period_idx").on(
      table.subcategoryId,
      table.period,
    ),
  ],
);
