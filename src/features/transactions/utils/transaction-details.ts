import { formatCurrency } from "../../../lib/utils/format-currency";
import { formatLongDate } from "../../../lib/utils/format-date";
import type { TransactionDetails } from "../types";
import { describeTransaction } from "./describe-transaction";

export type DetailRow = { label: string; value: string };

/** What the details screen says about each type of transaction. */
export function getTransactionDetails(entry: TransactionDetails) {
  // Without the note, the description's title names the category or the kind.
  const { title, amount, icon, color } = describeTransaction({ ...entry, note: null });
  const note = entry.note?.trim();
  const date = { label: "Date", value: formatLongDate(entry.date) };
  const wallet = entry.walletName;
  const destination = entry.destinationName ?? "Unknown wallet";

  let screenTitle: string;
  let rows: DetailRow[];

  if (entry.type === "transfer") {
    screenTitle = title;
    rows = [
      { label: "From", value: wallet },
      { label: "To", value: destination },
      date,
    ];
  } else if (entry.refundId) {
    screenTitle = "Refund";
    rows = [
      { label: "Category", value: entry.refundCategoryName ?? "Uncategorized" },
      { label: "Received in", value: wallet },
      date,
    ];
  } else if (entry.type === "adjustment") {
    screenTitle = "Adjustment";
    rows = [{ label: "Wallet", value: wallet }];

    // Older adjustments didn't save the balance, and working it out from
    // history would be wrong once anything has been deleted.
    if (entry.balanceAfter !== null) {
      rows.push(
        { label: "Previous balance", value: formatCurrency(entry.balanceAfter - entry.amount) },
        { label: "Adjusted balance", value: formatCurrency(entry.balanceAfter) },
      );
    }

    rows.push({ label: "Difference", value: amount }, date);
  } else {
    const isIncome = entry.type === "income";

    screenTitle = isIncome ? "Income" : "Expense";
    rows = [
      { label: "Category", value: entry.categoryName ?? "Uncategorized" },
      ...(entry.subcategoryName
        ? [{ label: "Subcategory", value: entry.subcategoryName }]
        : []),
      { label: isIncome ? "Received in" : "Paid with", value: wallet },
      date,
    ];
  }

  if (note) rows.push({ label: "Note", value: note });

  return { screenTitle, heading: title, amount, icon, color, rows };
}

/** Why the transaction can't be changed right now, if a wallet is archived. */
export function getArchivedNotice(entry: TransactionDetails) {
  const name = entry.walletArchived
    ? entry.walletName
    : entry.destinationArchived
      ? entry.destinationName
      : null;

  return name
    ? `${name} is archived. Restore it to edit or delete this transaction.`
    : null;
}

/**
 * Why the transaction can be deleted but not edited. Without the saved balance,
 * an adjustment has nothing to measure a new one from.
 */
export function getEditNotice(entry: TransactionDetails) {
  if (entry.refundId) return "This is a refund. Change or delete it from the refund itself.";

  if (entry.type === "adjustment" && entry.walletType === "credit") {
    return "This adjustment keeps a card's balance after an import. It can only be deleted.";
  }

  return entry.type === "adjustment" && entry.balanceAfter === null
    ? "This older adjustment didn't save its balance, so it can't be edited. Delete it and adjust again."
    : null;
}

/** The delete confirmation: what will happen to the wallet balances. */
export function getDeleteMessage(entry: TransactionDetails) {
  const money = formatCurrency(Math.abs(entry.amount));
  const { walletName: wallet, destinationName: destination } = entry;
  let effect: string;

  if (entry.type === "transfer") {
    effect =
      entry.destinationType === "credit"
        ? `${money} goes back to ${wallet}, and is owed on ${destination} again.`
        : `${money} moves back from ${destination} to ${wallet}.`;
  } else if (entry.type === "expense" && entry.walletType === "credit") {
    effect = `${money} is taken off what you owe on ${wallet}.`;
  } else if (entry.type === "income" || (entry.type === "adjustment" && entry.amount > 0)) {
    effect = `${money} is taken out of ${wallet}.`;
  } else {
    effect = `${money} goes back to ${wallet}.`;
  }

  return `${effect} This can't be undone.`;
}
