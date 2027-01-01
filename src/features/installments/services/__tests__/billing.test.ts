jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { installmentItems, transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { readData, replaceData } from "../../../data-management/services/data-service";
import { buildSummary } from "../../../home/utils/summary";
import { listTransactions } from "../../../transactions/services/transaction-service";
import { getStatements } from "../../../wallets/utils/statement-balance";
import { buildEqualSchedule } from "../../utils/schedule";
import { getStatementSchedule } from "../../utils/schedule-dates";
import { FEES_CATEGORY_ID } from "../fees-category";
import { createExistingPlan, createNewPlan } from "../installment-service";
import { postDueCharges } from "../post-charges";
import { getStatementInstallments } from "../statement-installments";
import { getUnbilledFrom, getUnbilledPrincipal } from "../unbilled-principal";

const describeWithSqlite = sqlite ? describe : describe.skip;
const at = (year: number, month: number, day: number) => new Date(year, month - 1, day, 0);
const noon = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12).getTime();

// The plan is saved "today", so its dates are set around a fixed clock.
beforeEach(() => jest.useFakeTimers({ now: noon(2027, 1, 10) }));
afterEach(() => jest.useRealTimers());

function setUp(balance = 0) {
  const database = createSqliteDatabase();
  database
    .insert(wallets)
    .values({
      id: "card",
      name: "Card",
      type: "credit",
      creditSubtype: "credit_card",
      billingDay: 5,
      dueDay: 25,
      balance,
      createdAt: noon(2026, 11, 1),
      updatedAt: 1,
    })
    .run();

  return database;
}

type Database = ReturnType<typeof setUp>;

const interest = { type: "fixed" as const, amount: 300 };
const items = (from: Date, principal = 9000) =>
  buildEqualSchedule({
    principal,
    interest,
    dates: getStatementSchedule({ billingDay: 5, dueDay: 25, from, count: 3 }),
  }).items;

const plan = {
  walletId: "card",
  interest,
  scheduleType: "equal" as const,
  billingMode: "statement" as const,
};
/** 9,000 bought on Jan 10, billed Feb 5, Mar 5 and Apr 5. */
const buy = (database: Database) =>
  createNewPlan(
    {
      ...plan,
      id: "p1",
      name: "Phone",
      items: items(at(2027, 2, 1)),
      purchase: { id: "buy", amount: 9000, categoryId: "cat_shopping", date: Date.now() },
    },
    database,
  );

const card = (database: Database) =>
  database.select().from(wallets).where(eq(wallets.id, "card")).get()!;
const charges = (database: Database) =>
  database
    .select()
    .from(transactions)
    .where(eq(transactions.categoryId, FEES_CATEGORY_ID))
    .all();

async function statements(database: Database, today: Date) {
  const wallet = card(database);

  return getStatements({
    walletId: "card",
    balance: wallet.balance,
    createdAt: wallet.createdAt,
    billingDay: 5,
    dueDay: 25,
    transactions: await listTransactions({ walletId: "card" }, database),
    today,
    ...getStatementInstallments("card", database),
    unbilled: getUnbilledPrincipal("card", getUnbilledFrom(5, today), database),
  });
}

describeWithSqlite("posting billed charges", () => {
  it("posts nothing until the day after the billing date", async () => {
    const database = setUp();
    await buy(database);

    expect(postDueCharges(database, noon(2027, 2, 5))).toBe(0);
    expect(postDueCharges(database, noon(2027, 2, 6))).toBe(1);

    expect(charges(database)).toMatchObject([
      { amount: 100, date: at(2027, 2, 5).getTime(), note: "Interest · Phone" },
    ]);
    expect(card(database).balance).toBe(-9100);
  });

  it("catches up on missed dates, once each", async () => {
    const database = setUp();
    await buy(database);

    expect(postDueCharges(database, noon(2027, 8, 1))).toBe(3);
    expect(postDueCharges(database, noon(2027, 8, 1))).toBe(0);

    expect(charges(database).map((entry) => entry.date)).toEqual(
      [at(2027, 2, 5), at(2027, 3, 5), at(2027, 4, 5)].map((date) => date.getTime()),
    );
    expect(card(database).balance).toBe(-9300);
    // The purchase stays whole, for budgets and spending.
    expect(database.select().from(transactions).where(eq(transactions.id, "buy")).get()?.amount).toBe(9000);
  });

  it("doesn't post again after a JSON restore", async () => {
    const database = setUp();
    await buy(database);
    postDueCharges(database, noon(2027, 2, 6));
    const copy = createSqliteDatabase();
    replaceData(readData(database), copy);

    expect(postDueCharges(copy, noon(2027, 2, 6))).toBe(0);
  });

  it("charges an archived card, and skips what was waived", async () => {
    const database = setUp();
    await buy(database);
    database.update(wallets).set({ isArchived: true }).run();
    database.update(installmentItems).set({ waivedAmount: 100 }).where(eq(installmentItems.id, "p1_2")).run();

    expect(postDueCharges(database, noon(2027, 8, 1))).toBe(2);
  });

  it("posts all or nothing", async () => {
    const database = setUp();
    await buy(database);
    // Takes the id the second charge would use.
    database
      .insert(transactions)
      .values({ id: "p1_2_charge", type: "adjustment", amount: 1, walletId: "card", date: 1, createdAt: 1, updatedAt: 1 })
      .run();
    const before = readData(database);

    expect(() => postDueCharges(database, noon(2027, 8, 1))).toThrow();

    expect(readData(database)).toEqual(before);
  });

  it("leaves what was billed before an older debt was added", async () => {
    const database = setUp();
    await createExistingPlan(
      {
        ...plan,
        id: "p2",
        name: "Laptop",
        items: items(at(2027, 1, 1), 6000),
        totalMonths: 3,
        includedInUsedCredit: false,
      },
      database,
    );

    expect(postDueCharges(database, noon(2027, 1, 10))).toBe(0);
    expect(postDueCharges(database, noon(2027, 2, 6))).toBe(1);
    // 6,000 principal, 100 billed before, 100 billed since.
    expect(card(database).balance).toBe(-6200);
    expect((await statements(database, at(2027, 1, 10))).last).toMatchObject({
      amount: 2100,
      remaining: 2100,
    });
  });
});

describeWithSqlite("statements with installments", () => {
  it("bills one payment a cycle, not the purchase", async () => {
    const database = setUp();
    await buy(database);

    const open = await statements(database, at(2027, 1, 10));
    expect(open.current.spent).toBe(3000);
    expect(open.last).toMatchObject({ amount: 0, remaining: 0 });

    postDueCharges(database, noon(2027, 2, 6));
    const closed = await statements(database, at(2027, 2, 6));

    expect(closed.last).toMatchObject({ amount: 3100, remaining: 3100 });
    expect(closed.current.spent).toBe(3000);
  });

  it("keeps ordinary spending and payments as they were", async () => {
    const database = setUp();
    await buy(database);
    database
      .insert(wallets)
      .values({ id: "cash", name: "Cash", type: "cash", balance: 0, createdAt: 1, updatedAt: 1 })
      .run();
    database
      .insert(transactions)
      .values([
        { id: "food", type: "expense", amount: 500, walletId: "card", categoryId: "cat_food", date: noon(2027, 1, 20), createdAt: 1, updatedAt: 1 },
        { id: "pay", type: "transfer", amount: 1600, walletId: "cash", destinationWalletId: "card", date: noon(2027, 2, 10), createdAt: 1, updatedAt: 1 },
      ])
      .run();
    // The 500 spent and the 1,600 paid move the balance.
    database.update(wallets).set({ balance: -9000 - 500 + 1600 }).where(eq(wallets.id, "card")).run();
    postDueCharges(database, noon(2027, 2, 11));

    expect((await statements(database, at(2027, 2, 11))).last).toMatchObject({
      amount: 3600,
      remaining: 2000,
    });
  });

  it("asks Home's reminder only for what is billed", async () => {
    const database = setUp();
    await buy(database);
    postDueCharges(database, noon(2027, 2, 20));
    const today = at(2027, 2, 20);
    const unbilled = { card: getUnbilledPrincipal("card", getUnbilledFrom(5, today), database) };

    expect(buildSummary([card(database)], [], today.getTime(), unbilled)[0]).toMatchObject({
      kind: "card-due",
      owed: 3100,
    });
  });
});
