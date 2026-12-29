jest.mock("../../../../db/client", () => ({ db: {} }));
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import {
  budgets,
  categories,
  goals,
  transactions,
  wallets,
} from "../../../../db/schema";
import {
  createSqliteDatabase,
  readMigrations,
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
import { inspectBackup, upgradeBackup } from "../backup-check";
import { deleteFinancialData, getDataSummary, replaceData } from "../data-service";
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

describeWithSqlite("restoring a backup", () => {
  async function source() {
    const database = await setUp();
    await createSubcategory({ id: "sub1", parentId: "cat_food", name: "Snacks" }, database);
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

  const everything = async (database: Database) => ({
    wallets: await database.select().from(wallets),
    categories: (await database.select().from(categories)).sort((a, b) =>
      a.id.localeCompare(b.id),
    ),
    transactions: await database.select().from(transactions),
  });

  it("replaces the data with an exact copy", async () => {
    const from = await source();
    const to = await target();

    replaceData(from, to);

    expect(await everything(to)).toEqual(await everything(from));
  });

  it("changes nothing when a row can't be written", async () => {
    const to = await target();
    const before = await everything(to);
    to.run(
      sql.raw(
        "CREATE TRIGGER stop BEFORE INSERT ON transactions BEGIN SELECT RAISE(ABORT, 'no'); END",
      ),
    );
    const from = await source();

    expect(() => replaceData(from, to)).toThrow();
    expect(await everything(to)).toEqual(before);
  });
});

describeWithSqlite("checking a backup", () => {
  async function backup(upTo?: number) {
    const database = createSqliteDatabase({ migrated: false });
    await migrate(database, readMigrations(upTo));
    return database;
  }

  it("accepts one and counts what is in it", async () => {
    const database = await backup();
    await addWallets(database);

    expect(inspectBackup(database, readMigrations())).toMatchObject({
      wallets: 2,
      transactions: 0,
      latest: null,
    });
    await upgradeBackup(database, readMigrations());
  });

  it("upgrades an older one", async () => {
    const database = await backup(3);

    inspectBackup(database, readMigrations());
    await upgradeBackup(database, readMigrations());

    expect(await database.select().from(transactions)).toEqual([]);
  });

  it("refuses one from a newer app", async () => {
    const database = await backup();

    expect(() => inspectBackup(database, readMigrations(4))).toThrow("newer");
  });

  it("refuses other databases", async () => {
    const empty = createSqliteDatabase({ migrated: false });
    expect(() => inspectBackup(empty, readMigrations())).toThrow("isn't a Minto backup");

    const trapped = await backup();
    trapped.run(
      sql.raw("CREATE TRIGGER t AFTER INSERT ON wallets BEGIN DELETE FROM goals; END"),
    );
    expect(() => inspectBackup(trapped, readMigrations())).toThrow("isn't a Minto backup");
  });
});
