import {
  getDayStart,
  getPeriodEnd,
  getPeriodStart,
  type Period,
} from "../../../lib/utils/period";
import { byCategory, sum } from "../../home/utils/summary";
import { toSpending } from "../../refunds/utils/spending-entries";
import type { TransactionEntry } from "../../transactions/types";

const TOP_COUNT = 3;
const DAY = 24 * 60 * 60 * 1000;
const WEEK_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTH_LABELS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** One bar pair of the cashflow chart. Amounts are integer centavos. */
export type CashflowBucket = { label: string; moneyIn: number; moneyOut: number };

type StatisticsOptions = {
  walletId: string;
  /** A credit card has no income: what comes in are its payments. */
  isCredit: boolean;
  period: Period;
  now?: number;
};

/** The days of a week, the seven-day weeks of a month or the months of a year. */
function getBucketLabels(period: Period, now: number) {
  if (period === "week") return WEEK_LABELS;
  if (period === "year") return MONTH_LABELS;

  const days = new Date(getPeriodEnd("month", now)).getDate();

  return Array.from({ length: Math.ceil(days / 7) }, (_, index) => `W${index + 1}`);
}

function getBucketIndex(period: Period, date: number, start: number) {
  if (period === "year") return new Date(date).getMonth();
  if (period === "month") return Math.floor((new Date(date).getDate() - 1) / 7);

  // Rounded, because a day with a clock change isn't exactly 24 hours.
  return Math.round((getDayStart(date) - start) / DAY);
}

/**
 * One wallet's money in and out this week, month or year. Transfers are kept
 * apart from income and expense, and adjustments only count as transactions.
 */
export function getWalletStatistics(
  transactions: readonly TransactionEntry[],
  { walletId, isCredit, period, now = Date.now() }: StatisticsOptions,
) {
  const start = getPeriodStart(period, now);
  const end = getPeriodEnd(period, now);
  const entries = transactions.filter((entry) => entry.date >= start && entry.date <= end);

  const own = entries.filter((entry) => entry.walletId === walletId);
  // Net of refunds, on the day each was given.
  const expenses = toSpending(entries).filter((entry) => entry.walletId === walletId);
  const transfersIn = entries.filter(
    (entry) => entry.type === "transfer" && entry.destinationWalletId === walletId,
  );
  const transfersOut = own.filter((entry) => entry.type === "transfer");
  const moneyIn = isCredit ? transfersIn : own.filter((entry) => entry.type === "income");

  const buckets: CashflowBucket[] = getBucketLabels(period, now).map((label) => ({
    label,
    moneyIn: 0,
    moneyOut: 0,
  }));

  for (const entry of moneyIn) {
    buckets[getBucketIndex(period, entry.date, start)]!.moneyIn += entry.amount;
  }
  for (const entry of expenses) {
    buckets[getBucketIndex(period, entry.date, start)]!.moneyOut += entry.amount;
  }

  const spent = sum(expenses);
  const top = byCategory(expenses)
    .filter((category) => category.total > 0)
    .slice(0, TOP_COUNT);
  const daysSoFar = Math.round((getDayStart(now) - start) / DAY) + 1;
  const biggest = expenses.reduce<TransactionEntry | null>(
    (largest, entry) =>
      entry.amount > 0 && (!largest || entry.amount > largest.amount) ? entry : largest,
    null,
  );

  return {
    buckets,
    moneyIn: sum(moneyIn),
    moneyOut: spent,
    top,
    rest: spent - top.reduce((total, category) => total + category.total, 0),
    averagePerDay: Math.round(spent / daysSoFar),
    biggest,
    count: entries.length,
    transfersIn: sum(transfersIn),
    transfersOut: sum(transfersOut),
  };
}
