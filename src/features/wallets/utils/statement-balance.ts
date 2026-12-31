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

/** What the last statement asked for and how much of it is still unpaid. */
export function getStatementBalance({
  walletId,
  balance,
  billingDay,
  dueDay,
  transactions,
  today,
}: StatementBalanceInput) {
  const closed = getLastClosing(billingDay, today);
  const after = new Date(closed.getFullYear(), closed.getMonth(), closed.getDate() + 1).getTime();
  let change = 0;
  let paid = 0;

  for (const entry of transactions) {
    if (entry.date < after) continue;

    for (const effect of balanceEffects(entry)) {
      if (effect.walletId === walletId) change += effect.amount;
    }
    if (entry.type === "transfer" && entry.destinationWalletId === walletId) {
      paid += entry.amount;
    }
  }

  // The balance on the closing day is today's without what came after it.
  const amount = Math.max(change - balance, 0);

  return {
    closed,
    due: getStatementDates(billingDay, dueDay, closed).due,
    amount,
    remaining: Math.max(amount - paid, 0),
  };
}
