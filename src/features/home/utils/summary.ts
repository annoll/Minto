/** The facts Minto tells on Home, worked out from what is on the phone. */
import { daysBetween } from "../../../lib/utils/format-date";
import { toSpending } from "../../refunds/utils/spending-entries";
import type { TransactionEntry } from "../../transactions/types";
import type { Wallet } from "../../wallets/types";
import { getStatementDates } from "../../wallets/utils/statement-dates";

/** A card payment is mentioned from this many days before it is due. */
export const DUE_SOON_DAYS = 7;
const MAX_CARDS = 2;
const MAX_SENTENCES = 3;

export type SummaryCategory = {
  name: string;
  icon: string | null;
  color: string | null;
  /** Integer centavos. */
  total: number;
};

export type SummarySentence =
  | { kind: "card-due"; wallet: Wallet; owed: number; days: number }
  | {
      kind: "income-today";
      total: number;
      categories: SummaryCategory[];
      /** Some of it is salary. */
      payday: boolean;
    }
  | { kind: "month-income"; total: number; categories: SummaryCategory[] }
  | { kind: "spent-today"; total: number; categories: SummaryCategory[] }
  | { kind: "no-spending" }
  | { kind: "top-category"; category: SummaryCategory };

/** Cards with money owed whose next due day is near, soonest first. */
function cardsDueSoon(
  wallets: readonly Wallet[],
  today: Date,
  unbilled: Readonly<Record<string, number>>,
): SummarySentence[] {
  return wallets
    .flatMap((wallet) => {
      // A card's balance is negative while money is owed.
      if (wallet.type !== "credit" || wallet.isArchived || wallet.balance >= 0) return [];

      // Without the statement day: the reminder is for the very next due day,
      // not the one belonging to the statement that hasn't closed yet.
      const { due } = getStatementDates(null, wallet.dueDay, today);
      if (!due) return [];

      const days = daysBetween(today, due);

      // Later installments aren't asked for yet.
      const owed = -wallet.balance - (unbilled[wallet.id] ?? 0);

      return days <= DUE_SOON_DAYS && owed > 0
        ? [{ kind: "card-due" as const, wallet, owed, days }]
        : [];
    })
    .sort((a, b) => a.days - b.days)
    .slice(0, MAX_CARDS);
}

export function sum(entries: readonly TransactionEntry[]) {
  return entries.reduce((total, entry) => total + entry.amount, 0);
}

/** Entries added up per category, the largest first. */
export function byCategory(entries: readonly TransactionEntry[]) {
  const categories = new Map<string, SummaryCategory>();

  for (const entry of entries) {
    const name = entry.categoryName ?? "Other";
    const category = categories.get(name);

    if (category) category.total += entry.amount;
    else {
      categories.set(name, {
        name,
        icon: entry.categoryIcon,
        color: entry.categoryColor,
        total: entry.amount,
      });
    }
  }

  return [...categories.values()].sort((a, b) => b.total - a.total);
}

/**
 * Up to three things worth saying, in this order: card payments due soon,
 * money received today, today's spending, money received this month (when none
 * came today), and this month's largest spending category. `transactions` must
 * hold this month's, and `unbilled` each card's installments not yet billed.
 */
export function buildSummary(
  wallets: readonly Wallet[],
  transactions: readonly TransactionEntry[],
  now: number = Date.now(),
  unbilled: Readonly<Record<string, number>> = {},
): SummarySentence[] {
  const sentences = cardsDueSoon(wallets, new Date(now), unbilled);
  const month = new Date(now);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const thisMonth = transactions.filter((entry) => entry.date >= monthStart);
  const isToday = (entry: TransactionEntry) => daysBetween(entry.date, now) === 0;

  const income = thisMonth.filter((entry) => entry.type === "income");
  const incomeToday = income.filter(isToday);
  const expenses = toSpending(thisMonth);
  const todays = expenses.filter(isToday);

  if (incomeToday.length > 0) {
    sentences.push({
      kind: "income-today",
      total: sum(incomeToday),
      categories: byCategory(incomeToday),
      payday: incomeToday.some((entry) => entry.categoryName === "Salary"),
    });
  }

  // Only what was bought: a refund doesn't take back today's shopping story.
  const bought = todays.filter((entry) => entry.amount > 0);
  if (bought.length > 0) {
    sentences.push({
      kind: "spent-today",
      total: sum(bought),
      categories: byCategory(bought),
    });
  } else {
    sentences.push({ kind: "no-spending" });
  }

  if (incomeToday.length === 0 && income.length > 0) {
    sentences.push({
      kind: "month-income",
      total: sum(income),
      categories: byCategory(income),
    });
  }

  // With nothing from an earlier day, it would only repeat today.
  const top = byCategory(expenses)[0];
  if (expenses.length > todays.length && top && top.total > 0) {
    sentences.push({ kind: "top-category", category: top });
  }

  return sentences.slice(0, MAX_SENTENCES);
}
