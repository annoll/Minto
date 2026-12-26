/** The facts Minto tells on Home, worked out from what is on the phone. */
import { daysBetween } from "../../../lib/utils/format-date";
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
  | { kind: "spent-today"; total: number; categories: SummaryCategory[] }
  | { kind: "no-spending" }
  | { kind: "top-category"; category: SummaryCategory };

/** Cards with money owed whose next due day is near, soonest first. */
function cardsDueSoon(wallets: readonly Wallet[], today: Date): SummarySentence[] {
  return wallets
    .flatMap((wallet) => {
      // A card's balance is negative while money is owed.
      if (wallet.type !== "credit" || wallet.isArchived || wallet.balance >= 0) return [];

      // Without the statement day: the reminder is for the very next due day,
      // not the one belonging to the statement that hasn't closed yet.
      const { due } = getStatementDates(null, wallet.dueDay, today);
      if (!due) return [];

      const days = daysBetween(today, due);

      return days <= DUE_SOON_DAYS
        ? [{ kind: "card-due" as const, wallet, owed: -wallet.balance, days }]
        : [];
    })
    .sort((a, b) => a.days - b.days)
    .slice(0, MAX_CARDS);
}

/** Expenses added up per category, the largest first. */
function byCategory(expenses: readonly TransactionEntry[]) {
  const categories = new Map<string, SummaryCategory>();

  for (const entry of expenses) {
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
 * Up to three things worth saying: card payments due soon, today's spending,
 * and this month's largest category. `transactions` must hold this month's.
 */
export function buildSummary(
  wallets: readonly Wallet[],
  transactions: readonly TransactionEntry[],
  now: number = Date.now(),
): SummarySentence[] {
  const sentences = cardsDueSoon(wallets, new Date(now));
  const month = new Date(now);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const expenses = transactions.filter(
    (entry) => entry.type === "expense" && entry.date >= monthStart,
  );
  const todays = expenses.filter((entry) => daysBetween(entry.date, now) === 0);

  if (todays.length > 0) {
    sentences.push({
      kind: "spent-today",
      total: todays.reduce((total, entry) => total + entry.amount, 0),
      categories: byCategory(todays),
    });
  } else {
    sentences.push({ kind: "no-spending" });
  }

  // With nothing from an earlier day, it would only repeat today.
  if (expenses.length > todays.length) {
    sentences.push({ kind: "top-category", category: byCategory(expenses)[0]! });
  }

  return sentences.slice(0, MAX_SENTENCES);
}
