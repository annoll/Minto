jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import {
  installmentPayments,
  transactions,
  wallets,
} from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { readData } from "../../../data-management/services/data-service";
import {
  deleteTransaction,
  listTransactions,
} from "../../../transactions/services/transaction-service";
import { createCardPayment } from "../../../wallets/services/transfer-service";
import { getStatements } from "../../../wallets/utils/statement-balance";
import { buildEqualSchedule } from "../../utils/schedule";
import { getStatementSchedule } from "../../utils/schedule-dates";
import { createNewPlan } from "../installment-service";
import { getPlan } from "../plan-queries";
import { postDueCharges } from "../post-charges";
import { settlePlan } from "../settlement-service";
import { getStatementInstallments } from "../statement-installments";
import { getUnbilledFrom, getUnbilledPrincipal } from "../unbilled-principal";

const describeWithSqlite = sqlite ? describe : describe.skip;
const noon = (month: number, day: number) => new Date(2027, month - 1, day, 12).getTime();
const clock = (month: number, day: number) => jest.setSystemTime(noon(month, day));
const stamps = { createdAt: 1, updatedAt: 1 };
const interest = { type: "fixed" as const, amount: 300 };

beforeEach(() => jest.useFakeTimers({ now: noon(1, 10) }));
afterEach(() => jest.useRealTimers());

/** 9,000 in three: 3,000 + 100 billed on Feb 5, Mar 5 and Apr 5, due the 25th. */
async function setUp() {
  const database = createSqliteDatabase();
  database
    .insert(wallets)
    .values([
      { id: "card", name: "Card", type: "credit", creditSubtype: "credit_card", billingDay: 5, dueDay: 25, balance: 0, ...stamps },
      { id: "later", name: "PayLater", type: "credit", creditSubtype: "bnpl", billingDay: 5, dueDay: 25, balance: 0, ...stamps },
      { id: "cash", name: "Cash", type: "cash", balance: 100000, ...stamps },
    ])
    .run();
  for (const [id, walletId] of [["p1", "card"], ["p2", "later"]]) {
    await createNewPlan(
      {
        id,
        walletId,
        name: id,
        interest,
        scheduleType: "equal",
        billingMode: "statement",
        items: buildEqualSchedule({
          principal: 9000,
          interest,
          dates: getStatementSchedule({ billingDay: 5, dueDay: 25, from: new Date(2027, 1, 1), count: 3 }),
        }).items,
        purchase: { id: `buy_${id}`, amount: 9000, categoryId: "cat_shopping", date: Date.now() },
      },
      database,
    );
  }

  return database;
}

type Database = Awaited<ReturnType<typeof setUp>>;
const balanceOf = (database: Database, id = "card") =>
  database.select().from(wallets).where(eq(wallets.id, id)).get()!.balance;
const pay = (database: Database, id: string, amount: number, to = "card") =>
  createCardPayment(
    { id, sourceWalletId: "cash", destinationWalletId: to, amount, date: Date.now() },
    database,
  );
const items = async (database: Database, id = "p1") =>
  (await getPlan(id, database))!.items.map((item) => [item.paid, item.status]);
const settle = (database: Database, amount: number, transferId = "settle") =>
  settlePlan({ planId: "p1", amount, transferId, sourceWalletId: "cash" }, database);

async function statement(database: Database) {
  const today = new Date();
  const wallet = database.select().from(wallets).where(eq(wallets.id, "card")).get()!;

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

describeWithSqlite("paying a card with installments", () => {
  it("takes partial and repeated payments, oldest first", async () => {
    const database = await setUp();
    clock(3, 10);

    await pay(database, "a", 1000);
    expect(await items(database)).toEqual([[1000, "overdue"], [0, "billed"], [0, "upcoming"]]);
    await pay(database, "b", 2600);

    expect(await items(database)).toEqual([[3100, "paid"], [500, "partial"], [0, "upcoming"]]);
    expect(database.select().from(installmentPayments).all().map((row) => row.amount)).toEqual([1000, 2100, 500]);
    // Posted on the way, and paid from the funding wallet.
    expect(balanceOf(database)).toBe(-5600);
    expect(balanceOf(database, "cash")).toBe(96400);
    // The other provider is untouched.
    expect((await items(database, "p2")).map(([paid]) => paid)).toEqual([0, 0, 0]);
  });

  it("shows what is overdue from the allocations", async () => {
    const database = await setUp();
    clock(3, 26);
    postDueCharges(database);

    expect((await items(database)).map(([, status]) => status)).toEqual(["overdue", "overdue", "upcoming"]);
  });

  it("refuses to pay what isn't billed, and writes nothing", async () => {
    const database = await setUp();
    clock(2, 10);
    postDueCharges(database);
    const before = readData(database);

    await expect(pay(database, "a", 3101)).rejects.toThrow("aren't billed yet");
    await expect(pay(database, "a", 99999)).rejects.toThrow("more than what is owed");

    expect(readData(database)).toEqual(before);
    await pay(database, "a", 3100);
  });

  it("can't record or allocate the same payment twice", async () => {
    const database = await setUp();
    clock(3, 10);
    await pay(database, "a", 1000);
    const before = readData(database);

    await expect(pay(database, "a", 1000)).rejects.toThrow();

    expect(readData(database)).toEqual(before);
    await expect(deleteTransaction("a", database)).rejects.toThrow("installment");
  });

  it("doesn't count a payment of an older item against the last statement", async () => {
    const database = await setUp();
    clock(3, 10);
    await pay(database, "a", 3100);

    // February's item was paid, so March's statement is still owed.
    expect((await statement(database)).last).toMatchObject({ amount: 3100, remaining: 3100 });
    await pay(database, "b", 3100);
    expect((await statement(database)).last?.remaining).toBe(0);
  });
});

describeWithSqlite("early settlement", () => {
  it("pays what is owed, waives future interest and keeps earlier payments", async () => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 1000);

    const result = await settle(database, 8100);

    expect(result).toEqual({ discount: 0, extraCharge: 0 });
    expect(balanceOf(database)).toBe(0);
    expect((await items(database)).map(([paid, status]) => [paid, status])).toEqual([
      [3100, "paid"],
      [3000, "paid"],
      [3000, "paid"],
    ]);
    expect(database.select().from(installmentPayments).where(eq(installmentPayments.transactionId, "a")).all()).toHaveLength(1);
    const plan = await getPlan("p1", database);
    expect(plan).toMatchObject({ settlementAmount: 8100, settlementTransactionId: "settle" });
    // No expense beyond the purchases and the one billed charge of each plan.
    expect(database.select().from(transactions).all().filter((entry) => entry.type === "expense")).toHaveLength(4);
    expect(postDueCharges(database, noon(8, 1))).toBe(2);
    expect(balanceOf(database)).toBe(0);
  });

  it("takes a waived billed charge off with an adjustment", async () => {
    const database = await setUp();
    clock(2, 10);

    const result = await settle(database, 2950);

    // Two later items, then February's billed interest and 50 of its principal.
    expect(result.discount).toBe(6150);
    expect((await getPlan("p1", database))!.items[0].waivedAmount).toBe(150);
    expect(balanceOf(database)).toBe(0);
    expect(database.select().from(transactions).where(eq(transactions.id, "p1_discount")).get()).toMatchObject({
      type: "adjustment",
      amount: 6150,
    });
    // The 100 charge stays as recorded, and is off the statement.
    expect((await statement(database)).last).toMatchObject({ amount: 2950, remaining: 0 });
  });

  it("records what was charged on top as a fee", async () => {
    const database = await setUp();
    clock(2, 10);

    await settle(database, 9300);

    expect(balanceOf(database)).toBe(0);
    expect(database.select().from(transactions).where(eq(transactions.id, "p1_settlement_fee")).get()).toMatchObject({
      type: "expense",
      amount: 200,
      categoryId: "cat_fees_interest",
    });
  });

  it("can forgive everything without a payment", async () => {
    const database = await setUp();

    await settle(database, 0);

    expect(balanceOf(database)).toBe(0);
    expect(balanceOf(database, "cash")).toBe(100000);
    expect((await items(database)).map(([, status]) => status)).toEqual(["waived", "waived", "waived"]);
  });

  it("happens once, and all or nothing", async () => {
    const database = await setUp();
    clock(2, 10);
    postDueCharges(database);
    const before = readData(database);

    await expect(settle(database, 200000)).rejects.toThrow("enough balance");
    await expect(settle(database, -1)).rejects.toThrow("valid");
    expect(readData(database)).toEqual(before);

    await settle(database, 9100);
    await expect(settle(database, 1, "again")).rejects.toThrow("already settled");
  });
});
