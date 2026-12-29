/**
 * Works out what a CSV file would add, before anything is saved: which rows are
 * new, which are already recorded and which can't be read.
 */
import { balanceEffects } from "../../transactions/utils/balance-effects";
import { unprotectText } from "./csv";
import { parseCsvAmount, parseCsvDate, type DateOrder } from "./csv-values";

export const IMPORT_FIELDS = [
  { field: "date", label: "Date", required: true, names: ["date", "transaction date", "posting date", "posted date"] },
  { field: "amount", label: "Amount", required: true, names: ["amount", "value", "total"] },
  { field: "type", label: "Type", required: false, names: ["type", "transaction type", "kind"] },
  { field: "category", label: "Category", required: false, names: ["category"] },
  { field: "subcategory", label: "Subcategory", required: false, names: ["subcategory", "sub category"] },
  { field: "wallet", label: "Wallet", required: false, names: ["wallet", "account"] },
  { field: "note", label: "Note", required: false, names: ["note", "notes", "description", "memo", "details"] },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["field"];

/** The column of each field, or null when the file doesn't have it. */
export type ColumnMapping = Record<ImportField, number | null>;

/** How to read a row when the file has no type column. */
export type TypeRule = "sign" | "expense" | "income";

const NOTE_LIMIT = 500;

export function guessMapping(header: readonly string[]): ColumnMapping {
  const titles = header.map((title) => title.trim().toLowerCase().replace(/[_-]+/g, " "));
  const taken = new Set<number>();
  const mapping = Object.fromEntries(
    IMPORT_FIELDS.map(({ field }) => [field, null]),
  ) as ColumnMapping;

  // Exact titles first, so "Subcategory" is never taken for "Category".
  for (const matches of [
    (title: string, name: string) => title === name,
    (title: string, name: string) => title.includes(name),
  ]) {
    for (const { field, names } of IMPORT_FIELDS) {
      if (mapping[field] !== null) continue;

      const index = titles.findIndex(
        (title, i) => !taken.has(i) && names.some((name) => matches(title, name)),
      );

      if (index >= 0) {
        mapping[field] = index;
        taken.add(index);
      }
    }
  }

  return mapping;
}

/** A transaction read from a file, not saved yet. */
export type ImportEntry = {
  type: "expense" | "income" | "transfer" | "adjustment";
  /** Integer centavos. Only an adjustment's can be negative. */
  amount: number;
  walletId: string;
  /** Set for transfers only. */
  destinationWalletId: string | null;
  /** Set for expenses and income only. */
  categoryId: string | null;
  subcategoryId: string | null;
  note: string | null;
  /** Milliseconds. */
  date: number;
};

export type PlannedRow = { line: number } & (
  | { status: "new" | "duplicate"; entry: ImportEntry }
  | { status: "invalid" | "skipped"; reason: string }
);

export type PlanWallet = { id: string; name: string; type: string; isArchived: boolean };

export type PlanCategory = {
  id: string;
  name: string;
  type: "expense" | "income";
  parentCategoryId: string | null;
  isHidden: boolean;
};

export type PlanInput = {
  /** The data rows, without the header. */
  rows: readonly (readonly string[])[];
  mapping: ColumnMapping;
  typeRule: TypeRule;
  dateOrder: DateOrder;
  /** For rows that name no wallet, or one that doesn't exist. */
  defaultWalletId: string | null;
  wallets: readonly PlanWallet[];
  /** Categories and subcategories of both types. */
  categories: readonly PlanCategory[];
  existing: readonly {
    type: string;
    amount: number;
    walletId: string;
    date: number;
    note: string | null;
  }[];
  now: number;
};

const TYPE_WORDS: Record<string, "expense" | "income" | "skip"> = {
  expense: "expense",
  debit: "expense",
  withdrawal: "expense",
  out: "expense",
  dr: "expense",
  income: "income",
  credit: "income",
  deposit: "income",
  in: "income",
  cr: "income",
  transfer: "skip",
  "card payment": "skip",
  adjustment: "skip",
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Two records with this in common are taken to be the same one. */
function duplicateKey(entry: PlanInput["existing"][number]) {
  const day = new Date(entry.date).toDateString();
  const note = (entry.note ?? "").trim().toLowerCase();

  return [entry.type, entry.walletId, entry.amount, day, note].join("|");
}

export function planImport(input: PlanInput) {
  const { mapping, wallets, categories, now } = input;
  const unknownWallets = new Set<string>();
  const unknownCategories = new Set<string>();
  const endOfToday = new Date(now).setHours(23, 59, 59, 999);
  // How many recorded transactions each row can still be a copy of.
  const recorded = new Map<string, number>();

  for (const entry of input.existing) {
    const key = duplicateKey(entry);
    recorded.set(key, (recorded.get(key) ?? 0) + 1);
  }

  function readRow(row: readonly string[], line: number): PlannedRow {
    const read = (field: ImportField) => {
      const column = mapping[field];
      return column === null ? "" : unprotectText(row[column]?.trim() ?? "");
    };
    const invalid = (reason: string): PlannedRow => ({ line, status: "invalid", reason });

    const typeText = read("type").toLowerCase();
    const word = typeText ? TYPE_WORDS[typeText] : undefined;

    if (word === "skip") {
      return { line, status: "skipped", reason: "Transfers and adjustments aren't imported." };
    }
    if (mapping.type !== null && !word) {
      return invalid(typeText ? `Unknown type "${read("type")}".` : "The type is empty.");
    }

    const signed = parseCsvAmount(read("amount"));
    if (signed === null) return invalid("The amount can't be read.");
    if (signed === 0) return invalid("The amount is zero.");

    const type =
      word ??
      (input.typeRule === "sign" ? (signed < 0 ? "expense" : "income") : input.typeRule);
    const amount = Math.abs(signed);

    let date = parseCsvDate(read("date"), input.dateOrder);
    if (date === null) return invalid("The date can't be read.");
    if (date > endOfToday) return invalid("The date is in the future.");
    // Noon of today may not have come yet.
    date = Math.min(date, now);

    const walletName = read("wallet");
    const named = walletName
      ? wallets.filter((wallet) => same(wallet.name, walletName))
      : [];
    let wallet = named.find((item) => !item.isArchived);

    if (!wallet && named.length) return invalid(`${named[0].name} is archived.`);
    if (!wallet) {
      if (walletName) unknownWallets.add(walletName);
      wallet = wallets.find(
        (item) => item.id === input.defaultWalletId && !item.isArchived,
      );
    }
    if (!wallet) return invalid("Choose a wallet for this row.");
    if (type === "income" && wallet.type === "credit") {
      return invalid("Income can't go to a credit wallet.");
    }

    const usable = categories.filter((item) => item.type === type && !item.isHidden);
    const categoryName = read("category");
    let category = usable.find(
      (item) => !item.parentCategoryId && same(item.name, categoryName),
    );

    if (!category) {
      if (categoryName) unknownCategories.add(categoryName);
      category = usable.find((item) => item.id === `cat_other_${type}`);
    }
    if (!category) return invalid("No category to file it under.");

    const subName = read("subcategory");
    const subcategory = usable.find(
      (item) => item.parentCategoryId === category.id && same(item.name, subName),
    );
    if (subName && !subcategory) unknownCategories.add(`${category.name} · ${subName}`);

    const entry: ImportEntry = {
      type,
      amount,
      walletId: wallet.id,
      destinationWalletId: null,
      categoryId: category.id,
      subcategoryId: subcategory?.id ?? null,
      note: read("note").slice(0, NOTE_LIMIT) || null,
      date,
    };
    const key = duplicateKey(entry);
    const copies = recorded.get(key) ?? 0;

    if (copies > 0) recorded.set(key, copies - 1);

    return { line, status: copies > 0 ? "duplicate" : "new", entry };
  }

  return {
    // Line 1 of the file is the header.
    rows: input.rows.map((row, index) => readRow(row, index + 2)),
    unknownWallets: [...unknownWallets],
    unknownCategories: [...unknownCategories],
  };
}

/** How much the entries add to or take from each wallet, in centavos. */
export function getWalletChanges(entries: readonly ImportEntry[]) {
  const changes = new Map<string, number>();

  for (const entry of entries) {
    for (const { walletId, amount } of balanceEffects(entry)) {
      changes.set(walletId, (changes.get(walletId) ?? 0) + amount);
    }
  }

  return changes;
}
