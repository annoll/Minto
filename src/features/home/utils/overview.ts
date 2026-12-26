import { getPeriodStart, type Period } from "../../../lib/utils/period";
import type { TransactionEntry } from "../../transactions/types";
import { byCategory, sum } from "./summary";

const TOP_COUNT = 3;

/**
 * The money in and out of this week, month or year, and where the most of it
 * went. `rest` is what was spent outside the top categories.
 */
export function getOverview(
  transactions: readonly TransactionEntry[],
  period: Period,
  now: number = Date.now(),
) {
  const start = getPeriodStart(period, now);
  const entries = transactions.filter((entry) => entry.date >= start);
  const expenses = entries.filter((entry) => entry.type === "expense");
  const expense = sum(expenses);
  const top = byCategory(expenses).slice(0, TOP_COUNT);

  return {
    expense,
    income: sum(entries.filter((entry) => entry.type === "income")),
    top,
    rest: expense - top.reduce((total, category) => total + category.total, 0),
  };
}
