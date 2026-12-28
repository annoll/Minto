import { toMonthKey, previousMonthKey } from "../../../lib/utils/month";
import { matchesSearch } from "../../../lib/utils/search";
import type { TransactionEntry } from "../types";

export type TransactionFilters = {
  query: string;
  type: TransactionEntry["type"] | "all";
  /** A wallet on either side of the transaction. */
  walletId: string | null;
  /** A key such as "2026-12". */
  month: string | null;
};

export const NO_FILTERS: TransactionFilters = {
  query: "",
  type: "all",
  walletId: null,
  month: null,
};

export function hasFilters({ query, type, walletId, month }: TransactionFilters) {
  return query.trim() !== "" || type !== "all" || walletId !== null || month !== null;
}

function kindOf({ type, destinationType }: TransactionEntry) {
  if (type === "transfer" && destinationType === "credit") return "card payment";
  return type;
}

/** The transactions that pass every filter, in the order given. */
export function filterTransactions(
  entries: readonly TransactionEntry[],
  { query, type, walletId, month }: TransactionFilters,
) {
  return entries.filter(
    (entry) =>
      (type === "all" || entry.type === type) &&
      (walletId === null ||
        entry.walletId === walletId ||
        entry.destinationWalletId === walletId) &&
      (month === null || toMonthKey(entry.date) === month) &&
      matchesSearch(query, {
        texts: [
          entry.note,
          entry.categoryName,
          entry.subcategoryName ?? null,
          entry.walletName,
          entry.destinationName,
          kindOf(entry),
        ],
        amount: entry.amount,
      }),
  );
}

/** This month, last month and every other month with entries, newest first. */
export function getMonthOptions(
  entries: readonly TransactionEntry[],
  today: number = Date.now(),
) {
  const months = new Set([toMonthKey(today), previousMonthKey(today)]);
  for (const entry of entries) months.add(toMonthKey(entry.date));

  return [...months].sort().reverse();
}
