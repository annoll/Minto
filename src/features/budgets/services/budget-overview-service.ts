import { listCategories } from "@/features/transactions/services/transaction-service";
import { getPeriodEnd, getPeriodStart, type Period } from "@/lib/utils/period";
import { BUDGET_PERIODS } from "../data/period-options";
import { getBudgetOverview } from "../utils/budget-overview";
import { isPastBudget } from "../utils/budget-summary";
import { listBudgets, listPeriodExpenses } from "./budget-service";

/** Each expense category's budget and spending for the running period. */
export async function loadBudgetOverview(period: Period, now: number = Date.now()) {
  const [categories, budgets, expenses] = await Promise.all([
    // Removed ones too, so their spending stays in the total.
    listCategories("expense", undefined, { withRemoved: true }),
    listBudgets(period, now),
    listPeriodExpenses(period, now),
  ]);

  return { overview: getBudgetOverview(categories, budgets, expenses), expenses };
}

/** The running week's, month's and year's budgets. */
export function loadAllBudgetOverviews(now: number = Date.now()) {
  return Promise.all(
    BUDGET_PERIODS.map(async ({ value }) => ({
      period: value,
      overview: (await loadBudgetOverview(value, now)).overview,
    })),
  );
}

/** Whether a saved expense left its category past one of its budgets. */
export async function isOverBudget(
  expense: { categoryId: string; date: number },
  now: number = Date.now(),
) {
  return isPastBudget(await loadAllBudgetOverviews(now), expense, (period) => ({
    start: getPeriodStart(period, now),
    end: getPeriodEnd(period, now),
  }));
}
