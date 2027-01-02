import {
  filterTransactions,
  type TransactionFilters,
} from "../../transactions/utils/filter-transactions";
import type { TransactionEntry } from "../../transactions/types";
import { protectText, toCsv } from "./csv";
import { formatCsvAmount, formatCsvDate } from "./csv-values";

export type ExportFilters = {
  /** Milliseconds, both included. Null leaves that side open. */
  from: number | null;
  to: number | null;
  type: TransactionFilters["type"];
  walletId: string | null;
};

export type RangePreset = "all" | "month" | "year" | "custom";

/** The dates a preset covers. A custom range includes both of its days. */
export function getExportRange(
  preset: RangePreset,
  custom: { from: Date; to: Date },
  now: number = Date.now(),
): Pick<ExportFilters, "from" | "to"> {
  const today = new Date(now);

  if (preset === "all") return { from: null, to: null };
  if (preset === "month") {
    return { from: new Date(today.getFullYear(), today.getMonth(), 1).getTime(), to: null };
  }
  if (preset === "year") {
    return { from: new Date(today.getFullYear(), 0, 1).getTime(), to: null };
  }

  return {
    from: new Date(custom.from).setHours(0, 0, 0, 0),
    to: new Date(custom.to).setHours(23, 59, 59, 999),
  };
}

export function filterForExport(
  entries: readonly TransactionEntry[],
  { from, to, type, walletId }: ExportFilters,
) {
  return filterTransactions(entries, { query: "", month: null, type, walletId }).filter(
    (entry) => (from === null || entry.date >= from) && (to === null || entry.date <= to),
  );
}

export const CSV_HEADER = [
  "Date",
  "Type",
  "Amount",
  "Wallet",
  "To wallet",
  "Category",
  "Subcategory",
  "Note",
];

function typeLabel({ type, destinationType, refundId }: TransactionEntry) {
  if (refundId) return "Refund";
  if (type === "expense") return "Expense";
  if (type === "income") return "Income";
  if (type === "adjustment") return "Adjustment";

  return destinationType === "credit" ? "Card payment" : "Transfer";
}

/** The transactions as a spreadsheet, with a mark so Excel reads it as UTF-8. */
export function buildTransactionsCsv(entries: readonly TransactionEntry[]) {
  const rows = entries.map((entry) => [
    formatCsvDate(entry.date),
    typeLabel(entry),
    formatCsvAmount(entry.amount),
    protectText(entry.walletName),
    protectText(entry.destinationName ?? ""),
    protectText(entry.categoryName ?? ""),
    protectText(entry.subcategoryName ?? ""),
    protectText(entry.note ?? ""),
  ]);

  return `\uFEFF${toCsv([CSV_HEADER, ...rows])}\r\n`;
}
