import type { TransactionEntry } from "../../transactions/types";
import { byCategory, sum } from "./summary";

const TOP_COUNT = 3;

/**
 * This month's money in and out, and where the most of it went. `rest` is what
 * was spent outside the top categories.
 */
export function getMonthOverview(
  transactions: readonly TransactionEntry[],
  now: number = Date.now(),
) {
  const month = new Date(now);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const thisMonth = transactions.filter((entry) => entry.date >= monthStart);
  const expenses = thisMonth.filter((entry) => entry.type === "expense");
  const expense = sum(expenses);
  const top = byCategory(expenses).slice(0, TOP_COUNT);

  return {
    expense,
    income: sum(thisMonth.filter((entry) => entry.type === "income")),
    top,
    rest: expense - top.reduce((total, category) => total + category.total, 0),
  };
}
