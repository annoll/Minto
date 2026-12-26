import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "../../../db/client";
import { budgets, categories, transactions } from "../../../db/schema";
import {
  getPeriodEnd,
  getPeriodStart,
  type Period,
} from "../../../lib/utils/period";

type BudgetDatabase = typeof db;

const STORED_PERIOD = { week: "weekly", month: "monthly", year: "yearly" } as const;

/** The `endDate` of a budget that repeats. */
const NO_END = new Date(9999, 11, 31).getTime();

/** A category's budget rows that overlap the running period. */
function currentBudget(categoryId: string, period: Period, now: number) {
  return and(
    eq(budgets.categoryId, categoryId),
    eq(budgets.period, STORED_PERIOD[period]),
    lte(budgets.startDate, getPeriodEnd(period, now)),
    gte(budgets.endDate, getPeriodStart(period, now)),
  );
}

/** The budgets of one kind of period that apply now. */
export async function listBudgets(
  period: Period,
  now: number = Date.now(),
  database: BudgetDatabase = db,
) {
  const rows = await database
    .select()
    .from(budgets)
    .where(
      and(
        eq(budgets.period, STORED_PERIOD[period]),
        lte(budgets.startDate, now),
        gte(budgets.endDate, now),
      ),
    );

  return rows.map((row) => ({ ...row, repeats: row.endDate === NO_END }));
}

/** Centavos spent per category in the running week, month or year. */
export async function getSpendingByCategory(
  period: Period,
  now: number = Date.now(),
  database: BudgetDatabase = db,
): Promise<Record<string, number>> {
  const rows = await database
    .select({
      categoryId: transactions.categoryId,
      total: sql<number>`sum(${transactions.amount})`.mapWith(Number),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.type, "expense"),
        gte(transactions.date, getPeriodStart(period, now)),
        lte(transactions.date, getPeriodEnd(period, now)),
      ),
    )
    .groupBy(transactions.categoryId);

  return Object.fromEntries(rows.map((row) => [row.categoryId ?? "", row.total]));
}

export type BudgetInput = {
  /** Used only when the category has no budget for this period yet. */
  id: string;
  categoryId: string;
  period: Period;
  /** Integer centavos. */
  amount: number;
  /** Off keeps it to the running period only. */
  repeats: boolean;
};

/**
 * Sets the budget of one category for one kind of period. The callback is
 * synchronous on purpose: see `transfer-service.ts`.
 */
export async function saveBudget(
  input: BudgetInput,
  now: number = Date.now(),
  database: BudgetDatabase = db,
) {
  const { id, categoryId, period, amount, repeats } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Amount must be a positive integer in centavos.");
  }

  database.transaction((tx) => {
    const category = tx
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .get();

    if (category?.type !== "expense") {
      throw new Error("Only an expense category can have a budget.");
    }

    const match = currentBudget(categoryId, period, now);
    const endDate = repeats ? NO_END : getPeriodEnd(period, now);

    if (tx.select().from(budgets).where(match).get()) {
      tx.update(budgets).set({ amount, endDate, updatedAt: now }).where(match).run();
      return;
    }

    tx.insert(budgets)
      .values({
        id,
        categoryId,
        amount,
        period: STORED_PERIOD[period],
        startDate: getPeriodStart(period, now),
        endDate,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  });
}

export async function removeBudget(
  categoryId: string,
  period: Period,
  now: number = Date.now(),
  database: BudgetDatabase = db,
) {
  await database.delete(budgets).where(currentBudget(categoryId, period, now));
}
