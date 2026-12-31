import { balanceEffects } from "../../transactions/utils/balance-effects";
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

type StatementBalanceInput = {
  walletId: string;
  /** The card's balance now, in centavos. Negative while money is owed. */
  balance: number;
  billingDay: number;
  dueDay: number | null;
  /** The card's transactions, at least those since the last closing. */
  transactions: readonly TransactionEntry[];
  today: Date;
};

function dayAfter(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

/**
 * What the last statement asked for and how much of it is still unpaid, and
 * what has been spent in the cycle that is still open.
 */
export function getStatementBalance({
  walletId,
  balance,
  billingDay,
  dueDay,
  transactions,
  today,
}: StatementBalanceInput) {
  const closed = getLastClosing(billingDay, today);
  const opened = dayAfter(closed);
  const after = opened.getTime();
  const next = getStatementDates(billingDay, dueDay, today);
  // Set whenever there is a statement day.
  const closes = next.closes!;
  const end = dayAfter(closes).getTime();
  let spent = 0;
  let change = 0;
  let paid = 0;

  for (const entry of transactions) {
    if (entry.date < after) continue;

    for (const effect of balanceEffects(entry)) {
      if (effect.walletId === walletId) change += effect.amount;
    }
    if (entry.type === "expense" && entry.walletId === walletId && entry.date < end) {
      spent += entry.amount;
    }
    if (entry.type === "transfer" && entry.destinationWalletId === walletId) {
      paid += entry.amount;
    }
  }

  // The balance on the closing day is today's without what came after it.
  const amount = Math.max(change - balance, 0);

  return {
    from: dayAfter(getLastClosing(billingDay, closed)),
    closed,
    due: getStatementDates(billingDay, dueDay, closed).due,
    amount,
    remaining: Math.max(amount - paid, 0),
    current: { from: opened, closes, due: next.due, spent },
  };
}
