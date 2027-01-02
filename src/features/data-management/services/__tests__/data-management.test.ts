jest.mock("../../../../db/client", () => ({ db: {} }));
import { sql } from "drizzle-orm";
import {
  budgets,
  categories,
  goalContributions,
  goals,
  transactions,
  wallets,
} from "../../../../db/schema";
import {
  createSqliteDatabase,
  sqlite,
} from "../../../../db/__tests__/sqlite-database";
import { saveBudget } from "../../../budgets/services/budget-service";
import {
  createCategory,
  createSubcategory,
  listSubcategories,
} from "../../../categories/services/category-service";
import {
  createEntry,
  deleteTransaction,
  listCategories,
  listTransactions,
} from "../../../transactions/services/transaction-service";
import { parseCsv } from "../../utils/csv";
import { buildTransactionsCsv, filterForExport, getExportRange } from "../../utils/export-csv";
import { guessMapping, planImport, type ImportEntry } from "../../utils/import-plan";
import { buildBackupJson, parseBackupJson, summarizeBackup } from "../../utils/backup-json";
import { isMintoCsv, planRestore } from "../../utils/restore-plan";
import { deleteFinancialData, getDataSummary, readData, replaceData } from "../data-service";
import { saveImport } from "../import-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

const now = new Date(2026, 11, 29, 18).getTime();
const day = (date: number) => new Date(2026, 11, date, 9, 30).getTime();

type Database = ReturnType<typeof createSqliteDatabase>;

async function addWallets(database: Database) {
  await database.insert(wallets).values([
    { id: "w1", name: "GCash", type: "ewallet", balance: 100000, createdAt: 1, updatedAt: 1 },
    {
      id: "card",
      name: "Card",
      type: "credit",
      creditSubtype: "credit_card",
      balance: -2000,
      createdAt: 2,
      updatedAt: 2,
    },
  ]);
}

async function setUp() {
  const database = createSqliteDatabase();
  await addWallets(database);
  await createEntry(
    {
      id: "t1",
      type: "expense",
      amount: 12500,
      walletId: "w1",
      categoryId: "cat_food",
      note: '=Lunch, "big"',
      date: day(20),
    },
    database,
  );
  return database;
}

const balance = async (database: Database, id = "w1") =>
  (await database.select().from(wallets)).find((wallet) => wallet.id === id)!.balance;

async function plan(database: Database, csv: string) {
  const [header, ...rows] = parseCsv(csv);
  const categoryRows = [
    ...(await listCategories("expense", database)),
    ...(await listCategories("income", database)),
    ...(await listSubcategories("expense", database)),
  ];

  return planImport({
    rows,
    mapping: guessMapping(header),
    typeRule: "sign",
    dateOrder: "mdy",
    defaultWalletId: "w1",
    wallets: await database.select().from(wallets),
    categories: categoryRows,
    existing: await listTransactions(undefined, database),
    now,
  });
}

const newEntries = (result: Awaited<ReturnType<typeof plan>>) =>
  result.rows.flatMap((row): ImportEntry[] => (row.status === "new" ? [row.entry] : []));

let ids = 0;
const createId = () => `new_${++ids}`;

describeWithSqlite("CSV export and import", () => {
  it("recognises its own export as already recorded", async () => {
    const database = await setUp();
    const csv = buildTransactionsCsv(await listTransactions(undefined, database));

    const result = await plan(database, csv);

    expect(result.rows).toMatchObject([{ status: "duplicate", entry: { amount: 12500 } }]);
  });

  it("filters by date, type and wallet", async () => {
    const database = await setUp();
    const entries = await listTransactions(undefined, database);
    const all = { from: null, to: null, type: "all" as const, walletId: null };

    expect(filterForExport(entries, all)).toHaveLength(1);
    expect(filterForExport(entries, { ...all, from: day(21) })).toHaveLength(0);
    expect(filterForExport(entries, { ...all, to: day(20) })).toHaveLength(1);
    expect(filterForExport(entries, { ...all, type: "income" })).toHaveLength(0);
    expect(filterForExport(entries, { ...all, walletId: "card" })).toHaveLength(0);
  });

  it("turns a range choice into dates", () => {
    const custom = { from: new Date(day(3)), to: new Date(day(5)) };

    expect(getExportRange("all", custom, now)).toEqual({ from: null, to: null });
    expect(getExportRange("month", custom, now).from).toBe(new Date(2026, 11, 1).getTime());
    expect(getExportRange("year", custom, now).from).toBe(new Date(2026, 0, 1).getTime());
    expect(getExportRange("custom", custom, now)).toEqual({
      from: new Date(2026, 11, 3).getTime(),
      to: new Date(2026, 11, 5, 23, 59, 59, 999).getTime(),
    });
  });

  it("sorts rows into new, duplicate, invalid and skipped", async () => {
    const database = await setUp();
    await createSubcategory({ id: "sub1", parentId: "cat_food", name: "Groceries" }, database);

    const result = await plan(
      database,
      [
        "Date,Amount,Category,Subcategory,Account,Description",
        '12/20/2026,-125.00,Food,,GCash,"=Lunch, ""big"""',
        '12/20/2026,-125.00,Food,,GCash,"=Lunch, ""big"""',
        "12/21/2026,-50,food,groceries,,Milk",
        "12/22/2026,500,Raket,,Maya,",
        "12/23/2026,abc,Food,,,",
        "01/05/2027,-10,Food,,,",
        "12/24/2026,300,Salary,,Card,",
      ].join("\n"),
    );

    expect(result.rows.map((row) => row.status)).toEqual([
      "duplicate",
      // The file may hold the same purchase twice.
      "new",
      "new",
      "new",
      "invalid",
      "invalid",
      "invalid",
    ]);
    expect(result.rows[2]).toMatchObject({
      entry: { categoryId: "cat_food", subcategoryId: "sub1", walletId: "w1" },
    });
    expect(result.rows[3]).toMatchObject({
      entry: { type: "income", categoryId: "cat_other_income" },
    });
    expect(result.unknownWallets).toEqual(["Maya"]);
    expect(result.unknownCategories).toEqual(["Raket"]);
  });

  it("skips transfers and adjustments", async () => {
    const database = await setUp();

    const result = await plan(database, "Date,Type,Amount\n2026-12-01,Transfer,10");

    expect(result.rows).toMatchObject([{ status: "skipped" }]);
  });

  it("moves wallet balances when asked to", async () => {
    const database = await setUp();
    const entries = newEntries(await plan(database, "Date,Amount\n2026-12-22,-100\n2026-12-23,40"));

    await saveImport(entries, { keepBalances: false, createId, now }, database);

    expect(await balance(database)).toBe(100000 - 12500 - 10000 + 4000);
    expect(await listTransactions(undefined, database)).toHaveLength(3);
  });

  it("keeps balances with an adjustment, and stays reversible", async () => {
    const database = await setUp();
    const before = await balance(database);
    // More than the wallet holds: old history.
    const entries = newEntries(
      await plan(database, "Date,Amount,Wallet\n2026-12-01,-5000,GCash\n2026-12-02,-30,Card"),
    );

    await saveImport(entries, { keepBalances: true, createId, now }, database);

    expect(await balance(database)).toBe(before);
    expect(await balance(database, "card")).toBe(-2000);
    const saved = await listTransactions(undefined, database);
    expect(saved.filter((entry) => entry.type === "adjustment")).toMatchObject([
      { amount: expect.any(Number) },
      { amount: expect.any(Number) },
    ]);

    // Deleting an imported entry and its adjustment comes back to the start.
    for (const entry of saved.filter((item) => item.id.startsWith("new_"))) {
      await deleteTransaction(entry.id, database).catch(() => undefined);
    }
    for (const entry of await listTransactions(undefined, database)) {
      if (entry.id !== "t1") await deleteTransaction(entry.id, database);
    }
    expect(await balance(database)).toBe(before);
    expect(await balance(database, "card")).toBe(-2000);
  });

  it("saves nothing when one wallet would go below zero", async () => {
    const database = await setUp();
    const entries = newEntries(
      await plan(database, "Date,Amount,Wallet\n2026-12-01,-1,Card\n2026-12-02,-5000,GCash"),
    );

    await expect(
      saveImport(entries, { keepBalances: false, createId, now }, database),
    ).rejects.toThrow("GCash");

    expect(await listTransactions(undefined, database)).toHaveLength(1);
    expect(await balance(database, "card")).toBe(-2000);
  });
});

describeWithSqlite("deleting all data", () => {
  it("leaves only the built-in categories", async () => {
    const database = await setUp();
    await createCategory(
      { id: "cat_pets", type: "expense", name: "Pets", icon: "paw", color: "#000000" },
      database,
    );
    await createSubcategory({ id: "sub1", parentId: "cat_food", name: "Snacks" }, database);
    await saveBudget(
      { id: "b1", categoryId: "cat_pets", period: "month", amount: 100, repeats: true },
      now,
      database,
    );
    await database.insert(goals).values({
      id: "g1",
      name: "Trip",
      targetAmount: 100,
      icon: "airplane",
      color: "#000000",
      createdAt: 1,
      updatedAt: 1,
    });
    expect(getDataSummary(database)).toEqual({
      wallets: 2,
      transactions: 1,
      budgets: 1,
      goals: 1,
      categories: 2,
      latest: day(20),
    });

    await deleteFinancialData(database);

    for (const table of [wallets, transactions, budgets, goals]) {
      expect(await database.select().from(table)).toEqual([]);
    }
    expect(await database.select().from(categories)).toHaveLength(15);
  });
});

describeWithSqlite("JSON backup", () => {
  /** Data that uses every table. */
  async function source() {
    const database = await setUp();
    await createSubcategory({ id: "sub1", parentId: "cat_food", name: "Snacks" }, database);
    await saveBudget(
      { id: "b1", categoryId: "cat_food", period: "month", amount: 100, repeats: true },
      now,
      database,
    );
    await database.insert(goals).values({
      id: "g1",
      name: "Trip",
      targetAmount: 100,
      icon: "airplane",
      color: "#000000",
      createdAt: 1,
      updatedAt: 1,
    });
    await database.insert(goalContributions).values({
      id: "c1",
      goalId: "g1",
      type: "contribution",
      amount: 50,
      date: day(21),
      createdAt: 1,
      updatedAt: 1,
    });
    return database;
  }

  async function target() {
    const database = createSqliteDatabase();
    await database.insert(wallets).values({
      id: "old",
      name: "Old",
      type: "cash",
      balance: 5,
      createdAt: 1,
      updatedAt: 1,
    });
    return database;
  }

  const sorted = (database: Database) =>
    Object.fromEntries(
      Object.entries(readData(database)).map(([name, rows]) => [
        name,
        [...rows].sort((a, b) => a.id.localeCompare(b.id)),
      ]),
    );

  /** The backup text, with one change made to it. */
  function altered(text: string, change: (file: any) => void) {
    const file = JSON.parse(text);
    change(file);
    return JSON.stringify(file);
  }

  it("restores an exact copy of everything", async () => {
    const from = await source();
    const to = await target();

    const { data } = parseBackupJson(buildBackupJson(readData(from), now));
    replaceData(data, to);

    expect(sorted(to)).toEqual(sorted(from));
    expect(summarizeBackup(data)).toEqual(getDataSummary(from));
  });

  it("refuses files that aren't a sound Minto backup", async () => {
    const text = buildBackupJson(readData(await source()));

    expect(() => parseBackupJson("Date,Amount")).toThrow("isn't a Minto JSON backup");
    expect(() => parseBackupJson('{"wallets": []}')).toThrow("isn't a Minto JSON backup");
    expect(() => parseBackupJson(altered(text, (file) => (file.format = 5)))).toThrow("newer");
    // Money is whole centavos.
    expect(() =>
      parseBackupJson(altered(text, (file) => (file.data.transactions[0].amount = 12.5))),
    ).toThrow("transactions, entry 1");
    expect(() =>
      parseBackupJson(altered(text, (file) => delete file.data.budgets)),
    ).toThrow("damaged");
  });

  it.each([
    ["points at a missing wallet", (file: any) => (file.data.transactions[0].walletId = "no")],
    ["breaks a database rule", (file: any) => (file.data.transactions[0].amount = -1)],
    ["repeats an id", (file: any) => file.data.wallets.push(file.data.wallets[0])],
  ])("changes nothing when a row %s", async (_, change) => {
    const to = await target();
    // Off, as on the phone, so only the restore's own check can catch it.
    to.run(sql.raw("PRAGMA foreign_keys = OFF"));
    const before = sorted(to);
    const { data } = parseBackupJson(
      altered(buildBackupJson(readData(await source())), change),
    );

    expect(() => replaceData(data, to)).toThrow();
    expect(sorted(to)).toEqual(before);
  });
});

describeWithSqlite("restoring a Minto CSV", () => {
  async function history() {
    const database = await setUp();
    await database.insert(wallets).values({
      id: "cash",
      name: "Cash",
      type: "cash",
      balance: 0,
      createdAt: 3,
      updatedAt: 3,
    });
    const base = { createdAt: 1, updatedAt: 1 };
    await database.insert(transactions).values([
      { ...base, id: "t2", type: "transfer", amount: 5000, walletId: "w1", destinationWalletId: "cash", date: day(21) },
      { ...base, id: "t3", type: "transfer", amount: 1000, walletId: "w1", destinationWalletId: "card", date: day(22) },
      { ...base, id: "t4", type: "adjustment", amount: -250, walletId: "cash", date: day(23) },
    ]);
    return database;
  }

  async function restorePlan(database: Database, csv: string) {
    const [header, ...rows] = parseCsv(csv);

    return planRestore({
      header,
      rows,
      wallets: await database.select().from(wallets),
      categories: await database.select().from(categories),
      existing: await listTransactions(undefined, database),
      now,
    });
  }

  const exported = async (database: Database) =>
    buildTransactionsCsv(await listTransactions(undefined, database));

  it("knows its own export from other files", async () => {
    expect(isMintoCsv(parseCsv(await exported(await history()))[0])).toBe(true);
    expect(isMintoCsv(["Date", "Amount"])).toBe(false);
  });

  it("finds nothing to add while everything is still there", async () => {
    const database = await history();

    const result = await restorePlan(database, await exported(database));

    expect(result.rows.map((row) => row.status)).toEqual(Array(4).fill("duplicate"));
  });

  it("adds back every type of transaction", async () => {
    const database = await history();
    const csv = await exported(database);
    const before = await listTransactions(undefined, database);
    const balances = await database.select().from(wallets);
    await database.delete(transactions);

    const result = await restorePlan(database, csv);
    const entries = result.rows.flatMap((row) => (row.status === "new" ? [row.entry] : []));
    await saveImport(entries, { keepBalances: true, createId, now }, database);

    const key = ({ type, amount, walletId, destinationWalletId, categoryId, note, date }: any) =>
      JSON.stringify([date, type, amount, walletId, destinationWalletId, categoryId, note]);
    const after = await listTransactions(undefined, database);
    const restored = after.filter((entry) => entry.date !== now);

    expect(restored.map(key).sort()).toEqual(before.map(key).sort());
    expect(await database.select().from(wallets)).toEqual(balances);
  });

  it("moves balances when asked to", async () => {
    const database = await history();
    const csv = await exported(database);
    await database.delete(transactions);

    const result = await restorePlan(database, csv);
    const entries = result.rows.flatMap((row) => (row.status === "new" ? [row.entry] : []));
    const before = await balance(database);
    await saveImport(entries, { keepBalances: false, createId, now }, database);

    expect(await balance(database)).toBe(before - 12500 - 5000 - 1000);
    expect(await balance(database, "cash")).toBe(5000 - 250);
    expect(await balance(database, "card")).toBe(-2000 + 1000);
  });

  it("lists the wallets that have to be added first", async () => {
    const database = await history();
    const csv = await exported(database);
    const empty = createSqliteDatabase();

    const result = await restorePlan(empty, csv);

    expect(result.rows.every((row) => row.status === "invalid")).toBe(true);
    expect(result.missingWallets.sort()).toEqual(["Card", "Cash", "GCash"]);
  });
});

describe("settings in a JSON backup", () => {
  const empty = {
    wallets: [],
    categories: [],
    transactions: [],
    budgets: [],
    goals: [],
    goalContributions: [],
    installmentPlans: [],
    installmentItems: [],
    installmentPayments: [],
    refunds: [],
    refundItems: [],
  };
  const preferences = {
    name: "Nol",
    theme: "dark" as const,
    accent: "blue" as const,
    outfit: { head: "cap" },
    reminders: { enabled: false, before: true, onDue: false, overdue: true },
  };

  it("comes back as it was saved", () => {
    const text = buildBackupJson(empty, 0, preferences);

    expect(parseBackupJson(text).preferences).toEqual(preferences);
  });

  it("is empty for an older file", () => {
    expect(parseBackupJson(buildBackupJson(empty, 0)).preferences).toEqual({});
  });

  it("leaves reminders out for a file made before them, or with broken ones", () => {
    const { reminders, ...before } = preferences;
    const file = JSON.parse(buildBackupJson(empty, 0, before));

    expect(parseBackupJson(JSON.stringify(file)).preferences).toEqual(before);
    file.preferences.reminders = { enabled: "yes" };
    expect(parseBackupJson(JSON.stringify(file)).preferences.reminders).toBeUndefined();
    expect(parseBackupJson(JSON.stringify(file)).preferences.name).toBe("Nol");
  });

  it("skips a value it can't read and keeps the rest", () => {
    const file = JSON.parse(buildBackupJson(empty, 0, preferences));
    file.preferences.accent = "rainbow";

    expect(parseBackupJson(JSON.stringify(file)).preferences).toEqual({
      name: "Nol",
      theme: "dark",
      outfit: { head: "cap" },
      reminders: preferences.reminders,
    });
  });
});
