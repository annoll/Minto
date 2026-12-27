import type { Period } from "../../../lib/utils/period";
import type { BudgetItem, BudgetOverview } from "./budget-overview";

export type PeriodOverview = { period: Period; overview: BudgetOverview };

export type PeriodBudgetItem = BudgetItem & { period: Period; budget: number };

export type BudgetSummary = {
  /** Every weekly, monthly and yearly budget added up, in centavos. */
  totalBudget: number;
  /**
   * What was spent against each of those budgets. An expense counts once for
   * every budget it falls under. Categories without a budget are left out.
   */
  totalSpent: number;
  /** What each category has spent, over all its budgets. */
  shares: { category: BudgetItem["category"]; spent: number }[];
  /** The budgets closest to (or furthest past) their limit. */
  top: PeriodBudgetItem[];
};

export function getBudgetSummary(
  overviews: readonly PeriodOverview[],
  limit = 3,
): BudgetSummary {
  const budgeted = overviews.flatMap(({ period, overview }) =>
    overview.items.flatMap((item) =>
      item.budget === null ? [] : [{ ...item, budget: item.budget, period }],
    ),
  );
  const shares = new Map<string, BudgetSummary["shares"][number]>();

  for (const { category, spent } of budgeted) {
    const total = (shares.get(category.id)?.spent ?? 0) + spent;

    if (total > 0) shares.set(category.id, { category, spent: total });
  }

  return {
    totalBudget: budgeted.reduce((total, item) => total + item.budget, 0),
    totalSpent: budgeted.reduce((total, item) => total + item.spent, 0),
    shares: [...shares.values()],
    // Not `progress`, which stops at 1.
    top: [...budgeted]
      .sort((a, b) => b.spent / b.budget - a.spent / a.budget)
      .slice(0, limit),
  };
}

/**
 * Whether an expense dated `date` leaves its category past one of the budgets
 * it counts toward. `overviews` are those of the running periods.
 */
export function isPastBudget(
  overviews: readonly PeriodOverview[],
  expense: { categoryId: string; date: number },
  getRange: (period: Period) => { start: number; end: number },
): boolean {
  return overviews.some(({ period, overview }) => {
    const item = overview.items.find(
      (entry) => entry.category.id === expense.categoryId,
    );
    if (!item || item.over <= 0) return false;

    const { start, end } = getRange(period);

    return expense.date >= (item.since ?? start) && expense.date <= end;
  });
}
