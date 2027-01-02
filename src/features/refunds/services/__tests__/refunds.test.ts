jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { budgets, refundItems, transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { listPeriodExpenses } from "../../../budgets/services/budget-service";
import { readData, replaceData } from "../../../data-management/services/data-service";
import { buildBackupJson, parseBackupJson } from "../../../data-management/utils/backup-json";
import { getOverview } from "../../../home/utils/overview";
import { createNewPlan } from "../../../installments/services/installment-service";
import { removePlan, undoSettlement, updatePlan } from "../../../installments/services/plan-actions";
import { getPlan } from "../../../installments/services/plan-queries";
import { postDueCharges } from "../../../installments/services/post-charges";
import { settlePlan } from "../../../installments/services/settlement-service";
import { getStatementInstallments } from "../../../installments/services/statement-installments";
import { getUnbilledFrom, getUnbilledPrincipal } from "../../../installments/services/unbilled-principal";
import { buildEqualSchedule } from "../../../installments/utils/schedule";
import { getStatementSchedule } from "../../../installments/utils/schedule-dates";
import {
  createEntry,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "../../../transactions/services/transaction-service";
import { createCardPayment } from "../../../wallets/services/transfer-service";
import { deleteWallet, getWalletFlow } from "../../../wallets/services/wallet-service";
import { getStatements } from "../../../wallets/utils/statement-balance";
import { splitByWeight } from "../../utils/refund-math";
import { getPurchaseRefunds, listRefundablePurchases, listRefunds } from "../refund-queries";
import { createRefund, deleteRefund, previewRefund, updateRefund } from "../refund-service";

const describeWithSqlite = sqlite ? describe : describe.skip;
const noon = (month: number, day: number, year = 2027) => new Date(year, month - 1, day, 12).getTime();
const clock = (month: number, day: number) => jest.setSystemTime(noon(month, day));
const stamps = { createdAt: 1, updatedAt: 1 };
const interest = { type: "fixed" as const, amount: 300 };

beforeEach(() => jest.useFakeTimers({ now: noon(1, 10) }));
afterEach(() => jest.useRealTimers());

type Database = ReturnType<typeof createSqliteDatabase>;

function setUp() {
  const database = createSqliteDatabase();
  const card = { type: "credit" as const, billingDay: 5, dueDay: 25, balance: 0, ...stamps };
  database
    .insert(wallets)
    .values([
      { id: "card", name: "Card", creditSubtype: "credit_card", ...card },
      { id: "later", name: "PayLater", creditSubtype: "bnpl", ...card },
      { id: "cash", name: "Cash", type: "cash", balance: 100000, ...stamps },
      { id: "bank", name: "Bank", type: "debit", balance: 100000, ...stamps },
      { id: "gcash", name: "GCash", type: "ewallet", balance: 100000, ...stamps },
    ])
    .run();

  return database;
}

const buy = (database: Database, id: string, walletId: string, amount = 5000, date = Date.now()) =>
  createEntry({ id, type: "expense", amount, walletId, categoryId: "cat_shopping", date }, database);

/** 9,000 in three: 3,000 + 100 billed on Feb 5, Mar 5 and Apr 5. */
const plan = (database: Database, walletId = "card") =>
  createNewPlan(
    {
      id: "p1",
      walletId,
      name: "Phone",
      interest,
      scheduleType: "equal",
      billingMode: "statement",
      items: buildEqualSchedule({
        principal: 9000,
        interest,
        dates: getStatementSchedule({ billingDay: 5, dueDay: 25, from: new Date(2027, 1, 1), count: 3 }),
      }).items,
      purchase: { id: "buy", amount: 9000, categoryId: "cat_shopping", date: Date.now() },
    },
    database,
  );

const refund = (
  database: Database,
  id: string,
  amount: number,
  destinationWalletId = "cash",
  purchaseId = "buy",
  date = Date.now(),
) => createRefund({ id, purchaseId, amount, destinationWalletId, date }, database);
const edit = (database: Database, id: string, amount: number, destinationWalletId = "cash", date = Date.now()) =>
  updateRefund({ id, purchaseId: "buy", amount, destinationWalletId, date }, database);
const balance = (database: Database, id: string) =>
  database.select().from(wallets).where(eq(wallets.id, id)).get()!.balance;
const balances = (database: Database) =>
  Object.fromEntries(database.select().from(wallets).all().map((row) => [row.id, row.balance]));
const schedule = (database: Database) =>
  getPlan("p1", database)!.items.map((item) => [
    item.principalAmount - item.refundedPrincipal,
    item.interestAmount - item.refundedInterest,
    item.dueDate,
    item.paid,
  ]);
const pay = (database: Database, id: string, amount: number, to = "card") =>
  createCardPayment(
    { id, sourceWalletId: "cash", destinationWalletId: to, amount, date: Date.now() },
    database,
  );
const everything = (database: Database) => readData(database);

async function statement(database: Database, id = "card") {
  const today = new Date();

  return getStatements({
    walletId: id,
    balance: balance(database, id),
    createdAt: noon(1, 1),
    billingDay: 5,
    dueDay: 25,
    transactions: await listTransactions({ walletId: id }, database),
    today,
    ...getStatementInstallments(id, database),
    unbilled: getUnbilledPrincipal(id, getUnbilledFrom(5, today), database),
  });
}

describeWithSqlite("refunds to money wallets", () => {
  it.each(["cash", "bank", "gcash"])("gives back to %s without counting as income", async (id) => {
    const database = setUp();
    await buy(database, "buy", id);

    await refund(database, "r1", 2000, id);

    expect(balance(database, id)).toBe(97000);
    const rows = database.select().from(transactions).all();
    expect(rows.map((row) => row.type).sort()).toEqual(["adjustment", "expense"]);
    expect(await getWalletFlow(id, database)).toEqual({ income: 0, expense: 3000 });
  });

  it("takes several parts up to the purchase, and no more", async () => {
    const database = setUp();
    await buy(database, "buy", "cash");

    await refund(database, "r1", 2000);
    expect(listRefunds(database).refunds[0].status).toBe("partial");
    await expect(refund(database, "r2", 3001)).rejects.toThrow("left to refund");
    await expect(refund(database, "r1", 100)).rejects.toThrow("already saved");
    await refund(database, "r2", 3000, "bank");

    expect(listRefunds(database)).toMatchObject({ total: 5000 });
    expect(listRefunds(database).refunds.map((row) => row.status)).toEqual(["full", "full"]);
    expect(listRefundablePurchases(database)).toEqual([]);
  });

  it("refuses what isn't a purchase, and bad dates", async () => {
    const database = setUp();
    await buy(database, "buy", "cash", 5000, noon(1, 5));
    await createEntry(
      { id: "pay", type: "income", amount: 100, walletId: "cash", categoryId: "cat_salary", date: Date.now() },
      database,
    );
    await refund(database, "r1", 100);

    for (const id of ["pay", "r1_wallet", "nothing"]) {
      await expect(refund(database, "x", 50, "cash", id)).rejects.toThrow("Only an expense");
    }
    await expect(refund(database, "x", 50, "cash", "buy", noon(1, 4))).rejects.toThrow("before the purchase");
    await expect(refund(database, "x", 50, "cash", "buy", noon(1, 11))).rejects.toThrow("future");
    await expect(refund(database, "x", 50, "card")).rejects.toThrow("card it was bought with");
    await expect(refund(database, "x", 0)).rejects.toThrow("above zero");
  });

  it("edits and deletes back to exactly what was there", async () => {
    const database = setUp();
    await buy(database, "buy", "cash");
    const before = everything(database);

    await refund(database, "r1", 2000);
    await edit(database, "r1", 500, "bank");
    expect(balances(database)).toMatchObject({ cash: 95000, bank: 100500 });
    await updateRefund(
      { id: "r1", purchaseId: "buy", amount: 500, destinationWalletId: "bank", date: Date.now(), note: "OR 12" },
      database,
    );
    expect(listRefunds(database).refunds[0].refund.note).toBe("OR 12");
    await deleteRefund("r1", database);

    expect(everything(database)).toEqual({ ...before, wallets: expect.anything() });
    expect(balances(database)).toMatchObject({ cash: 95000, bank: 100000 });
  });

  it("lets an edit keep money already spent, but not take back more than there is", async () => {
    const database = setUp();
    database.update(wallets).set({ balance: 5000 }).where(eq(wallets.id, "cash")).run();
    await buy(database, "buy", "cash");
    await refund(database, "r1", 5000);
    await buy(database, "spent", "cash", 5000);

    await edit(database, "r1", 5000);
    const before = everything(database);
    await expect(deleteRefund("r1", database)).rejects.toThrow("enough balance");
    await expect(edit(database, "r1", 100)).rejects.toThrow("enough balance");
    expect(everything(database)).toEqual(before);
  });

  it("is protected from the transaction screens", async () => {
    const database = setUp();
    await buy(database, "buy", "cash");
    await refund(database, "r1", 100);

    await expect(deleteTransaction("r1_wallet", database)).rejects.toThrow("refund");
    await expect(deleteTransaction("buy", database)).rejects.toThrow("has refunds");
    await expect(
      updateTransaction(
        { id: "buy", type: "expense", amount: 10, walletId: "cash", categoryId: "cat_shopping", date: Date.now(), note: "" },
        database,
      ),
    ).rejects.toThrow("has refunds");
    await expect(deleteWallet("cash", database)).rejects.toThrow();
  });

  it("previews without saving anything", async () => {
    const database = setUp();
    await buy(database, "buy", "cash");
    const before = everything(database);
    const input = { id: "r1", purchaseId: "buy", amount: 2000, destinationWalletId: "cash", date: Date.now() };

    expect(previewRefund(input, {}, database)).toMatchObject({ toDebt: 0, toWallet: 2000, remaining: 3000 });
    expect(everything(database)).toEqual(before);
  });
});

describeWithSqlite("refunds and spending periods", () => {
  it("credits the month of the refund, leaving the purchase's month alone", async () => {
    const database = setUp();
    await buy(database, "buy", "cash", 5000, noon(12, 20, 2026));
    await refund(database, "r1", 2000);

    const total = async (now: number) =>
      (await listPeriodExpenses("month", now, database)).reduce((sum, row) => sum + row.amount, 0);
    expect(await total(noon(12, 25, 2026))).toBe(5000);
    expect(await total(noon(1, 10))).toBe(-2000);
    const overview = getOverview(await listTransactions({}, database), "month", noon(1, 10));
    expect(overview).toMatchObject({ expense: -2000, income: 0, top: [] });

    await edit(database, "r1", 2000, "cash", noon(12, 28, 2026));
    expect(await total(noon(12, 30, 2026))).toBe(3000);
    expect(await total(noon(1, 10))).toBe(0);
    expect(database.select().from(budgets).all()).toEqual([]);
  });
});

describeWithSqlite("credit card and PayLater refunds", () => {
  it("lowers the card's debt and counts in the cycle of the refund date", async () => {
    const database = setUp();
    await buy(database, "buy", "card", 5000, noon(1, 10));
    clock(2, 10);
    await buy(database, "other", "card", 1000);

    await refund(database, "r1", 2000, "card");

    expect(balance(database, "card")).toBe(-4000);
    const { last, current } = await statement(database);
    // The 1,000 credit of this cycle comes off what the last one still asks.
    expect(last).toMatchObject({ amount: 5000, remaining: 4000 });
    expect(current.spent).toBe(-1000);
    await deleteRefund("r1", database);
    expect((await statement(database)).current.spent).toBe(1000);
  });

  it("can go to another wallet, leaving the card alone", async () => {
    const database = setUp();
    await buy(database, "buy", "card");

    await refund(database, "r1", 2000, "bank");

    expect(balances(database)).toMatchObject({ card: -5000, bank: 102000 });
  });

  it("can't overpay a card already paid", async () => {
    const database = setUp();
    await buy(database, "buy", "card");
    await pay(database, "a", 4000);

    await expect(refund(database, "r1", 2000, "card")).rejects.toThrow("Choose another wallet");
    await refund(database, "r1", 1000, "card");
    expect(balance(database, "card")).toBe(0);
  });

  it("clears what PayLater is owed first and gives back the rest", async () => {
    const database = setUp();
    await buy(database, "buy", "later");
    await pay(database, "a", 4000, "later");

    const effect = await refund(database, "r1", 3000, "gcash");

    expect(effect).toMatchObject({ toDebt: 1000, toWallet: 2000 });
    expect(balances(database)).toMatchObject({ later: 0, gcash: 102000 });
    await deleteRefund("r1", database);
    expect(balances(database)).toMatchObject({ later: -1000, gcash: 100000 });
  });
});

describeWithSqlite.each(["card", "later"])("installment refunds on %s", (walletId) => {
  it("shares the refund over the coming payments and their interest", async () => {
    const database = setUp();
    await plan(database, walletId);
    const dates = schedule(database).map((row) => row[2]);

    await refund(database, "r1", 3000);

    expect(schedule(database)).toEqual(dates.map((due) => [2000, 67, due, 0]));
    expect(balance(database, walletId)).toBe(-6000);
    expect(balance(database, "cash")).toBe(100000);
    await refund(database, "r2", 3000);
    expect(schedule(database).map((row) => row.slice(0, 2))).toEqual([[1000, 33], [1000, 33], [1000, 33]]);
    await deleteRefund("r1", database);
    await deleteRefund("r2", database);
    expect(schedule(database)).toEqual(dates.map((due) => [3000, 100, due, 0]));
    expect(database.select().from(refundItems).all()).toEqual([]);
    expect(balance(database, walletId)).toBe(-9000);
  });

  it("clears a fully refunded plan without charging interest", async () => {
    const database = setUp();
    await plan(database, walletId);

    await refund(database, "r1", 9000);

    clock(5, 10);
    expect(postDueCharges(database)).toBe(0);
    expect(getPlan("p1", database)!.summary).toMatchObject({ state: "completed", remaining: 0, futureCharges: 0 });
    expect(balance(database, walletId)).toBe(0);
  });

  it("keeps payments and billed interest, and returns the excess", async () => {
    const database = setUp();
    await plan(database, walletId);
    clock(2, 10);
    await pay(database, "a", 3100, walletId);
    const paid = getPlan("p1", database)!.payments;

    const effect = await refund(database, "r1", 8000, "bank");

    expect(effect).toMatchObject({ toDebt: 6000, toWallet: 2000 });
    expect(getPlan("p1", database)!.payments).toEqual(paid);
    expect(schedule(database)[0].slice(0, 2)).toEqual([3000, 100]);
    expect(balance(database, walletId)).toBe(0);
    expect(balance(database, "bank")).toBe(102000);
    expect(getPlan("p1", database)!.summary.state).toBe("completed");
  });

  it("reduces a billed payment once nothing later is left", async () => {
    const database = setUp();
    await plan(database, walletId);
    clock(2, 10);

    await refund(database, "r1", 7000);

    expect(schedule(database).map((row) => row.slice(0, 2))).toEqual([[2000, 100], [0, 0], [0, 0]]);
    expect(balance(database, walletId)).toBe(-2100);
    expect((await statement(database, walletId)).last).toMatchObject({ amount: 2100, remaining: 2100 });
  });

  it("edits to another amount as if it had been typed first", async () => {
    const expected = setUp();
    await plan(expected, walletId);
    await refund(expected, "r1", 4500);
    const database = setUp();
    await plan(database, walletId);
    await refund(database, "r1", 1000);

    await edit(database, "r1", 4500);

    expect(schedule(database)).toEqual(schedule(expected));
    expect(balances(database)).toEqual(balances(expected));
  });

  it("works around settlement and protects the plan", async () => {
    const database = setUp();
    await plan(database, walletId);
    clock(1, 20);
    await refund(database, "r1", 3000);

    await expect(removePlan("p1", database)).rejects.toThrow("refunds");
    await expect(updatePlan("p1", { name: "x", future: [] }, database)).rejects.toThrow("refund");
    await settlePlan({ planId: "p1", amount: 6000, transferId: "s", sourceWalletId: "cash" }, database);
    await expect(deleteRefund("r1", database)).rejects.toThrow("settlement first");
    await refund(database, "r2", 1000);
    expect(balance(database, "cash")).toBe(95000);
    await undoSettlement("p1", database);
    await deleteRefund("r1", database);
    expect(balance(database, walletId)).toBe(-9000);
    expect(schedule(database).map((row) => row.slice(0, 2))).toEqual([[3000, 100], [3000, 100], [3000, 100]]);
  });
});

describeWithSqlite("refunds in backups", () => {
  it("comes back whole, and older files restore without refunds", async () => {
    const database = setUp();
    await plan(database);
    await refund(database, "r1", 3000);
    const text = buildBackupJson(everything(database));

    const restored = createSqliteDatabase();
    replaceData(parseBackupJson(text).data, restored);
    expect(everything(restored)).toEqual(everything(database));
    expect(getPurchaseRefunds("buy", restored).refunded).toBe(3000);

    const old = JSON.parse(text);
    old.format = 3;
    delete old.data.refunds;
    delete old.data.refundItems;
    for (const item of old.data.installmentItems) {
      delete item.refundedPrincipal;
      delete item.refundedInterest;
    }
    const parsed = parseBackupJson(JSON.stringify(old)).data;
    expect(parsed.refunds).toEqual([]);
    expect(parsed.installmentItems[0]).toMatchObject({ refundedPrincipal: 0, refundedInterest: 0 });
  });
});

describe("splitByWeight", () => {
  it("shares exactly, without passing a weight", () => {
    expect(splitByWeight(10, [3, 3, 3, 3])).toEqual([2, 2, 3, 3]);
    expect(splitByWeight(9, [3, 3, 3])).toEqual([3, 3, 3]);
    expect(splitByWeight(2, [1, 0, 1])).toEqual([1, 0, 1]);
    expect(splitByWeight(0, [])).toEqual([]);
  });
});
