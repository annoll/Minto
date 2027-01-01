import type { TransactionEntry } from "../../transactions/types";
import { getStatementDates } from "./statement-dates";

/**
 * The last day a statement closed, before today: a statement closing today is
 * still open until the day ends.
 */
export function getLastClosing(billingDay: number, today: Date): Date {
  const year = today.getFullYear();
  const month = today.getMonth();
  // A day the month doesn't have (31 in April) is its last day.
  const closingIn = (at: number) =>
    new Date(year, at, Math.min(billingDay, new Date(year, at + 1, 0).getDate()));
  const thisMonth = closingIn(month);

  return thisMonth < new Date(year, month, today.getDate()) ? thisMonth : closingIn(month - 1);
}

function dayAfter(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

/** The first day of the cycle behind the last statement: load from here. */
export function getLastCycleStart(billingDay: number, today: Date): Date {
  return dayAfter(getLastClosing(billingDay, getLastClosing(billingDay, today)));
}

type StatementInput = {
  walletId: string;
  /** The card's balance now, in centavos. Negative while money is owed. */
  balance: number;
  /** When the card was added to the app. */
  createdAt: number;
  billingDay: number;
  dueDay: number | null;
  /** The card's transactions, at least those since `getLastCycleStart`. */
  transactions: readonly TransactionEntry[];
  today: Date;
  /** Debt not billed by the last closing, such as later installments. */
  unbilled?: number;
};

/**
 * The last closed cycle and the one still open, from the spending recorded in
 * each. What was already owed when the card was added belongs to neither, as
 * there is no telling which statement it was on.
 */
export function getStatements({
  walletId,
  balance,
  createdAt,
  billingDay,
  dueDay,
  transactions,
  today,
  unbilled = 0,
}: StatementInput) {
  const closed = getLastClosing(billingDay, today);
  const from = getLastCycleStart(billingDay, today);
  const opened = dayAfter(closed);
  const next = getStatementDates(billingDay, dueDay, today);
  // Set whenever there is a statement day.
  const closes = next.closes!;
  const end = dayAfter(closes).getTime();
  let lastSpent = 0;
  let currentSpent = 0;
  let paid = 0;

  for (const entry of transactions) {
    if (entry.date < from.getTime()) continue;

    const isOpen = entry.date >= opened.getTime();

    if (entry.type === "expense" && entry.walletId === walletId) {
      if (!isOpen) lastSpent += entry.amount;
      else if (entry.date < end) currentSpent += entry.amount;
    }
    if (isOpen && entry.type === "transfer" && entry.destinationWalletId === walletId) {
      paid += entry.amount;
    }
  }

  const created = new Date(createdAt);
  const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate());
  // A cycle that closed before the card was added only counts with spending in it.
  const hasLast = closed >= createdDay || lastSpent > 0;

  return {
    last: hasLast
      ? {
          from,
          to: closed,
          due: getStatementDates(billingDay, dueDay, closed).due,
          amount: lastSpent,
          // Never more than the card still owes of what has been billed.
          remaining: Math.max(Math.min(lastSpent - paid, -balance - unbilled), 0),
        }
      : null,
    current: { from: opened, to: closes, spent: currentSpent },
  };
}
