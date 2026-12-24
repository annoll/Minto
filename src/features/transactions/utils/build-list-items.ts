import { formatDayHeading, formatRelativeDate } from "../../../lib/utils/format-date";
import type { TransactionEntry } from "../types";
import { describeTransaction, type TransactionDescription } from "./describe-transaction";

export type TransactionListItem =
  | { kind: "header"; key: string; title: string }
  | (TransactionDescription & {
      kind: "transaction";
      key: string;
      type: TransactionEntry["type"];
      /** Set only in a list without date headers. */
      date?: string;
    });

/**
 * Turns transactions, newest first, into list rows. With `grouped`, a date
 * header goes before each day; `headerIndices` says where they are.
 */
export function buildListItems(
  entries: readonly TransactionEntry[],
  {
    grouped,
    today = Date.now(),
    walletId,
  }: { grouped: boolean; today?: number; walletId?: string },
) {
  const items: TransactionListItem[] = [];
  const headerIndices: number[] = [];
  let currentDay = "";

  for (const entry of entries) {
    const day = new Date(entry.date).toDateString();

    if (grouped && day !== currentDay) {
      currentDay = day;
      headerIndices.push(items.length);
      items.push({
        kind: "header",
        key: `day-${day}`,
        title: formatDayHeading(entry.date, { today }),
      });
    }

    items.push({
      kind: "transaction",
      key: entry.id,
      type: entry.type,
      date: grouped ? undefined : formatRelativeDate(entry.date, { today }),
      ...describeTransaction(entry, walletId),
    });
  }

  return { items, headerIndices };
}
