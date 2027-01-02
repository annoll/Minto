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
  /** Set on an expense that money came back from. */
  tag?: string;
};

/**
 * What a history row says about a transaction. The note is the title when
 * there is one, otherwise the category or the kind of transaction.
 *
 * In one wallet's own list, pass `viewedWalletId`: the wallet's name is left
 * out, and a transfer is signed by whether money came in or went out.
 */
export function describeTransaction(
  entry: TransactionEntry,
  viewedWalletId?: string,
): TransactionDescription {
  const money = formatCurrency(Math.abs(entry.amount));
  const note = entry.note?.trim();
  const walletName = viewedWalletId ? "" : entry.walletName;

  if (entry.type === "transfer") {
    const isCardPayment = entry.destinationType === "credit";

    return {
      title: note || (isCardPayment ? "Card payment" : "Transfer"),
      subtitle: `${entry.walletName} → ${entry.destinationName ?? "Unknown wallet"}`,
      amount: !viewedWalletId
        ? money
        : `${entry.destinationWalletId === viewedWalletId ? "+" : "-"}${money}`,
      icon: isCardPayment ? "card" : "swap-horizontal",
      color: null,
    };
  }

  if (entry.refundId) {
    return {
      title: note || "Refund",
      subtitle: [entry.refundCategoryName, walletName].filter(Boolean).join(" · "),
      amount: `+${money}`,
      icon: "arrow-undo",
      color: entry.refundCategoryColor ?? null,
    };
  }

  if (entry.type === "adjustment") {
    return {
      title: note || "Balance adjustment",
      subtitle: walletName,
      amount: `${entry.amount < 0 ? "-" : "+"}${money}`,
      icon: "options",
      color: null,
    };
  }

  const category = [entry.categoryName ?? "Uncategorized", entry.subcategoryName]
    .filter(Boolean)
    .join(" · ");

  return {
    title: note || category,
    // The category isn't repeated when it is already the title.
    subtitle: note ? [category, walletName].filter(Boolean).join(" · ") : walletName,
    amount: `${entry.type === "income" ? "+" : "-"}${money}`,
    icon: entry.categoryIcon ?? "grid",
    color: entry.categoryColor,
    ...(entry.type === "expense" && entry.refundedAmount
      ? { tag: entry.refundedAmount >= entry.amount ? "Refunded" : "Partly refunded" }
      : {}),
  };
}
