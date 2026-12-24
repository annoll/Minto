import { formatCurrency } from "../../../lib/utils/format-currency";
import type { TransactionEntry } from "../types";

export type TransactionDescription = {
  title: string;
  subtitle: string;
  /** Formatted, with its sign. */
  amount: string;
  /** An Ionicons name. */
  icon: string;
  /** The category's color. Transfers and adjustments have none. */
  color: string | null;
};

/**
 * What a history row says about a transaction. The note is the title when
 * there is one, otherwise the category or the kind of transaction.
 */
export function describeTransaction(entry: TransactionEntry): TransactionDescription {
  const money = formatCurrency(Math.abs(entry.amount));
  const note = entry.note?.trim();

  if (entry.type === "transfer") {
    const isCardPayment = entry.destinationType === "credit";

    return {
      title: note || (isCardPayment ? "Card payment" : "Transfer"),
      subtitle: `${entry.walletName} → ${entry.destinationName ?? "Unknown wallet"}`,
      amount: money,
      icon: isCardPayment ? "card" : "swap-horizontal",
      color: null,
    };
  }

  if (entry.type === "adjustment") {
    return {
      title: note || "Balance adjustment",
      subtitle: entry.walletName,
      amount: `${entry.amount < 0 ? "-" : "+"}${money}`,
      icon: "options",
      color: null,
    };
  }

  const category = entry.categoryName ?? "Uncategorized";

  return {
    title: note || category,
    // The category isn't repeated when it is already the title.
    subtitle: note ? `${category} · ${entry.walletName}` : entry.walletName,
    amount: `${entry.type === "income" ? "+" : "-"}${money}`,
    icon: entry.categoryIcon ?? "grid",
    color: entry.categoryColor,
  };
}
