/**
 * Works out which transactions of a CSV made by Minto are missing, so they can
 * be added back. Nothing already recorded is changed.
 */
import { unprotectText } from "./csv";
import { detectDateOrder, parseCsvAmount, parseCsvDate } from "./csv-values";
import { CSV_HEADER } from "./export-csv";
import type { ImportEntry, PlanCategory, PlanWallet, PlannedRow } from "./import-plan";

type Recorded = {
  type: string;
  amount: number;
  walletId: string;
  destinationWalletId: string | null;
  date: number;
  note: string | null;
};

export type RestoreInput = {
  header: readonly string[];
  rows: readonly (readonly string[])[];
  wallets: readonly PlanWallet[];
  /** Categories and subcategories of both types, removed ones included. */
  categories: readonly PlanCategory[];
  existing: readonly Recorded[];
  now: number;
};

const TYPES: Record<string, ImportEntry["type"]> = {
  expense: "expense",
  // Comes back as the balance change, without its link to the purchase.
  refund: "adjustment",
  income: "income",
  transfer: "transfer",
  "card payment": "transfer",
  adjustment: "adjustment",
};

const normal = (value: string) => value.trim().toLowerCase();

/** Whether the file has the columns that Export CSV writes. */
export function isMintoCsv(header: readonly string[]) {
  const titles = new Set(header.map(normal));

  return CSV_HEADER.every((title) => titles.has(normal(title)));
}

/** Down to the minute, which is what the file keeps. */
function sameRecordKey(entry: Recorded) {
  return [
    entry.type,
    entry.walletId,
    entry.destinationWalletId ?? "",
    entry.amount,
    Math.floor(entry.date / 60_000),
    normal(entry.note ?? ""),
  ].join("|");
}

export function planRestore({ header, rows, wallets, categories, existing, now }: RestoreInput) {
  const columns = new Map(header.map((title, index) => [normal(title), index]));
  const missingWallets = new Set<string>();
  const unknownCategories = new Set<string>();
  const endOfToday = new Date(now).setHours(23, 59, 59, 999);
  // How many recorded transactions each row can still be a copy of.
  const recorded = new Map<string, number>();

  for (const entry of existing) {
    const key = sameRecordKey(entry);
    recorded.set(key, (recorded.get(key) ?? 0) + 1);
  }

  const read = (row: readonly string[], title: string) =>
    unprotectText(row[columns.get(normal(title)) ?? -1]?.trim() ?? "");

  // Excel may rewrite the dates when the file is saved again.
  const { order } = detectDateOrder(rows.map((row) => read(row, "Date")));

  /** The wallet of that name, or why there is none to use. */
  function findWallet(name: string): PlanWallet | string {
    if (!name) return "The wallet is empty.";

    const named = wallets.filter((wallet) => normal(wallet.name) === normal(name));
    const found = named.find((wallet) => !wallet.isArchived);

    if (found) return found;
    if (named.length) return `${named[0].name} is archived.`;

    missingWallets.add(name);
    return `There is no wallet named ${name}.`;
  }

  /** A removed category counts, but one still in use comes first. */
  function findCategory(
    type: string,
    name: string,
    parentId: string | null,
  ): PlanCategory | undefined {
    const matches = categories.filter(
      (item) =>
        item.type === type &&
        item.parentCategoryId === parentId &&
        normal(item.name) === normal(name),
    );

    return matches.find((item) => !item.isHidden) ?? matches[0];
  }

  function readRow(row: readonly string[], line: number): PlannedRow {
    const invalid = (reason: string): PlannedRow => ({ line, status: "invalid", reason });
    const type = TYPES[normal(read(row, "Type"))];
    if (!type) return invalid("The type is unknown.");

    const signed = parseCsvAmount(read(row, "Amount"));
    if (signed === null) return invalid("The amount can't be read.");
    if (type === "adjustment" ? signed === 0 : signed <= 0) {
      return invalid("The amount isn't valid.");
    }

    const date = parseCsvDate(read(row, "Date"), order);
    if (date === null) return invalid("The date can't be read.");
    if (date > endOfToday) return invalid("The date is in the future.");

    const wallet = findWallet(read(row, "Wallet"));
    // Both ends are looked up, so every missing wallet is listed at once.
    const destination = type === "transfer" ? findWallet(read(row, "To wallet")) : null;

    if (typeof wallet === "string") return invalid(wallet);
    if (typeof destination === "string") return invalid(destination);
    if (destination?.id === wallet.id) return invalid("Both wallets are the same.");
    if (wallet.type === "credit" && (type === "transfer" || type === "income")) {
      return invalid(`${wallet.name} is a credit wallet, so it can't do this.`);
    }

    let categoryId: string | null = null;
    let subcategoryId: string | null = null;

    if (type === "expense" || type === "income") {
      const name = read(row, "Category");
      let category = findCategory(type, name, null);

      if (!category) {
        if (name) unknownCategories.add(name);
        category = categories.find((item) => item.id === `cat_other_${type}`);
      }
      if (!category) return invalid("No category to file it under.");

      const subName = read(row, "Subcategory");
      const subcategory = subName ? findCategory(type, subName, category.id) : undefined;
      if (subName && !subcategory) unknownCategories.add(`${category.name} · ${subName}`);

      categoryId = category.id;
      subcategoryId = subcategory?.id ?? null;
    }

    const entry: ImportEntry = {
      type,
      amount: signed,
      walletId: wallet.id,
      destinationWalletId: destination?.id ?? null,
      categoryId,
      subcategoryId,
      note: read(row, "Note") || null,
      date: Math.min(date, now),
    };
    const key = sameRecordKey(entry);
    const copies = recorded.get(key) ?? 0;

    if (copies > 0) recorded.set(key, copies - 1);

    return { line, status: copies > 0 ? "duplicate" : "new", entry };
  }

  return {
    // Line 1 of the file is the header.
    rows: rows.map((row, index) => readRow(row, index + 2)),
    missingWallets: [...missingWallets],
    unknownCategories: [...unknownCategories],
  };
}
