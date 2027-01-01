jest.mock("../../../../db/client", () => ({ db: {} }));
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import {
  installmentItems,
  installmentPayments,
  installmentPlans,
  transactions,
  wallets,
} from "../../../../db/schema";
import {
  createSqliteDatabase,
  readMigrations,
  sqlite,
} from "../../../../db/__tests__/sqlite-database";
import {
  deleteFinancialData,
  readData,
  replaceData,
} from "../../../data-management/services/data-service";
import {
  buildBackupJson,
  parseBackupJson,
} from "../../../data-management/utils/backup-json";
import {
  deleteTransaction,
  updateTransaction,
} from "../../../transactions/services/transaction-service";
import { deleteWallet } from "../../../wallets/services/wallet-service";

const describeWithSqlite = sqlite ? describe : describe.skip;
const stamps = { createdAt: 1, updatedAt: 1 };

type Database = ReturnType<typeof createSqliteDatabase>;

const card = {
  id: "card",
  name: "Card",
  type: "credit" as const,
  creditSubtype: "bnpl" as const,
  balance: -12000,
  ...stamps,
};
const cash = { id: "cash", name: "Cash", type: "cash" as const, balance: 5000, ...stamps };
const purchase = {
  id: "buy",
  type: "expense" as const,
  amount: 12000,
  walletId: "card",
  categoryId: "cat_shopping",
  date: 10,
  ...stamps,
};
const payment = {
  id: "pay",
  type: "transfer" as const,
  amount: 1000,
  walletId: "cash",
  destinationWalletId: "card",
  date: 20,
  ...stamps,
};
const plan = {
  id: "p1",
  walletId: "card",
  name: "Phone",
  origin: "new" as const,
  purchaseTransactionId: "buy",
  principalAmount: 12000,
  totalMonths: 12,
  scheduleType: "equal" as const,
  billingMode: "statement" as const,
  ...stamps,
};
const existing = {
  ...plan,
  id: "p2",
  origin: "existing" as const,
  purchaseTransactionId: null,
};
const item = { id: "i1", planId: "p1", number: 1, billingDate: 15, principalAmount: 1000, ...stamps };
const paid = { id: "a1", itemId: "i1", transactionId: "pay", amount: 1000, ...stamps };

function setUp() {
  const database = createSqliteDatabase();
  database.insert(wallets).values([card, cash]).run();
  database.insert(transactions).values([purchase, payment]).run();
  database.insert(installmentPlans).values([plan, existing]).run();
  database.insert(installmentItems).values(item).run();
  database.insert(installmentPayments).values(paid).run();
  return database;
}

const rows = (database: Database) => readData(database);

describeWithSqlite("migration 0007", () => {
  it("adds the tables and leaves what was recorded alone", async () => {
    const database = createSqliteDatabase({ migrated: false });
    await migrate(database, readMigrations(6));
    database.insert(wallets).values([card, cash]).run();
    database.insert(transactions).values([purchase, payment]).run();
    const read = () => [
      database.select().from(wallets).all(),
      database.select().from(transactions).all(),
      database.all(sql`SELECT * FROM categories ORDER BY id`),
    ];
    const before = read();

    await migrate(database, readMigrations());

    expect(read()).toEqual(before);
    expect(database.select().from(installmentPlans).all()).toEqual([]);
  });
});

describeWithSqlite("installment tables", () => {
  it.each([
    ["a new plan without its purchase", { ...plan, id: "x", purchaseTransactionId: null }],
    ["an existing plan with a purchase", { ...existing, id: "x", purchaseTransactionId: "pay" }],
    ["a rate without its basis", { ...existing, id: "x", interestType: "rate" as const }],
    ["a settlement without its amount", { ...existing, id: "x", settledAt: 5 }],
  ])("refuses %s", (_, row) => {
    const database = setUp();

    expect(() => database.insert(installmentPlans).values(row).run()).toThrow();
  });

  it("keeps the amount actually paid to settle early", () => {
    const database = setUp();

    database
      .insert(installmentPlans)
      .values({ ...existing, id: "x", settledAt: 5, settlementAmount: 9500 })
      .run();

    expect(rows(database).installmentPlans.find((row) => row.id === "x")?.settlementAmount).toBe(9500);
  });
});

describeWithSqlite("rows an installment uses", () => {
  it.each(["buy", "pay"])("can't delete transaction %s", async (id) => {
    const database = setUp();
    const before = rows(database);

    await expect(deleteTransaction(id, database)).rejects.toThrow("installment");

    expect(rows(database)).toEqual(before);
  });

  it("locks the amount of a purchase but not its note", async () => {
    const database = setUp();
    const change = {
      id: "buy",
      type: "expense" as const,
      walletId: "card",
      categoryId: "cat_shopping",
      date: 10,
    };

    await expect(
      updateTransaction({ ...change, amount: 11000, note: "" }, database),
    ).rejects.toThrow("installment");
    await updateTransaction({ ...change, amount: 12000, note: "Phone" }, database);

    expect(rows(database).transactions.find((row) => row.id === "buy")?.note).toBe("Phone");
  });

  it("keeps a wallet that only has an existing plan", async () => {
    const database = createSqliteDatabase();
    database.insert(wallets).values(card).run();
    database.insert(installmentPlans).values(existing).run();

    await expect(deleteWallet("card", database)).rejects.toThrow("can't be deleted");
  });
});

describeWithSqlite("installments in backups", () => {
  it("come back from a JSON backup", () => {
    const from = setUp();
    const to = setUp();

    replaceData(parseBackupJson(buildBackupJson(readData(from))).data, to);

    expect(rows(to)).toEqual(rows(from));
  });

  it("are empty for a format 1 file", () => {
    const file = JSON.parse(buildBackupJson(readData(createSqliteDatabase())));
    file.format = 1;
    delete file.data.installmentPlans;
    delete file.data.installmentItems;
    delete file.data.installmentPayments;

    expect(parseBackupJson(JSON.stringify(file)).data).toMatchObject({
      installmentPlans: [],
      installmentItems: [],
      installmentPayments: [],
    });
  });

  it("are removed by Delete all", async () => {
    const database = setUp();

    await deleteFinancialData(database);

    expect(rows(database)).toMatchObject({
      wallets: [],
      installmentPlans: [],
      installmentItems: [],
      installmentPayments: [],
    });
  });
});
