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
import { archiveWallet, deleteWallet } from "../../../wallets/services/wallet-service";
import { buildBackupJson, parseBackupJson } from "../../../data-management/utils/backup-json";
import { replaceData } from "../../../data-management/services/data-service";
import { buildOverview } from "../../utils/plan-summary";
import {
  cancelPlan,
  correctPayment,
  editSettlement,
  removePlan,
  reversePayment,
  undoSettlement,
  updatePlan,
} from "../plan-actions";
import { listPlans } from "../plan-queries";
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

const state = (database: Database, id = "p1") => getPlan(id, database)!.summary.state;
const snapshot = (database: Database) => ({
  balances: [balanceOf(database), balanceOf(database, "cash")],
  items: getPlan("p1", database)!.items.map((item) => [
    item.billingDate,
    item.dueDate,
    item.waivedAmount,
    item.paid,
  ]),
  expenses: database.select().from(transactions).all().filter((row) => row.type === "expense").length,
});

describeWithSqlite("undoing and correcting payments", () => {
  it("puts balances and statuses back, and shares later payments out again", async () => {
    const database = await setUp();
    clock(3, 10);
    await pay(database, "a", 3100);
    jest.advanceTimersByTime(1000);
    await pay(database, "b", 1000);

    await reversePayment("a", database);

    expect(await items(database)).toEqual([[1000, "overdue"], [0, "billed"], [0, "upcoming"]]);
    expect(balanceOf(database)).toBe(-8200);
    expect(balanceOf(database, "cash")).toBe(99000);
    await reversePayment("b", database);
    expect(balanceOf(database, "cash")).toBe(100000);
    expect(database.select().from(installmentPayments).all()).toEqual([]);
    await expect(reversePayment("b", database)).rejects.toThrow("no longer exists");
  });

  it("records a correction in one go, or changes nothing", async () => {
    const database = await setUp();
    clock(3, 10);
    await pay(database, "a", 3100);
    const before = readData(database);
    const changes = { id: "fixed", sourceWalletId: "cash", date: noon(3, 9) };

    await expect(correctPayment("a", { ...changes, amount: 999999 }, database)).rejects.toThrow();
    expect(readData(database)).toEqual(before);

    await correctPayment("a", { ...changes, amount: 500 }, database);
    expect((await items(database))[0]).toEqual([500, "overdue"]);
    expect(balanceOf(database, "cash")).toBe(99500);
    expect(getPlan("p1", database)!.payments).toMatchObject([
      { transactionId: "fixed", amount: 500, applied: 500, sourceName: "Cash", numbers: [1] },
    ]);
  });

  it("asks for the settlement to be undone first", async () => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 1000);
    await settle(database, 8100);

    await expect(reversePayment("a", database)).rejects.toThrow("Undo that settlement");
    await expect(reversePayment("settle", database)).rejects.toThrow("Undo the settlement");
  });
});

describeWithSqlite("settlement dates and undo", () => {
  it.each([
    ["exact", 8100],
    ["discounted", 2000],
    ["with a fee", 9000],
  ])("restores a %s settlement exactly", async (_name, amount) => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 1000);
    const before = snapshot(database);

    await settle(database, amount);
    expect(state(database)).toBe("settled");
    await undoSettlement("p1", database);

    expect(state(database)).toBe("active");
    expect(snapshot(database)).toEqual(before);
    await settle(database, amount, "again");
    expect(state(database)).toBe("settled");
  });

  it("can be dated earlier, but not before interest already added", async () => {
    const database = await setUp();
    clock(3, 10);
    const input = { planId: "p1", amount: 9000, transferId: "s", sourceWalletId: "cash" };

    await expect(settlePlan({ ...input, date: noon(2, 1) }, database)).rejects.toThrow("later date");
    await expect(settlePlan({ ...input, date: noon(3, 20) }, database)).rejects.toThrow("future");
    await settlePlan({ ...input, date: noon(3, 8) }, database);

    expect(getPlan("p1", database)!.settledAt).toBe(noon(3, 8));
    expect(getPlan("p1", database)!.payments[0].date).toBe(noon(3, 8));
  });
});

describeWithSqlite("cancelling, editing and removing", () => {
  it("takes the debt off when the provider collects nothing", async () => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 1000);

    await cancelPlan("p1", "remove", database);

    expect(state(database)).toBe("cancelled");
    expect(balanceOf(database)).toBe(0);
    expect(getPlan("p1", database)!.payments).toHaveLength(1);
    await undoSettlement("p1", database);
    expect(balanceOf(database)).toBe(-8100);
  });

  it("keeps the rest as card debt without the future interest", async () => {
    const database = await setUp();
    clock(2, 10);

    await cancelPlan("p1", "keep", database);

    expect(state(database)).toBe("cancelled");
    expect(balanceOf(database)).toBe(-9100);
    clock(2, 11);
    await pay(database, "a", 9100);
    expect(balanceOf(database)).toBe(0);
  });

  it("changes only the payments to come, keeping their principal", async () => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 3100);
    const plan = getPlan("p1", database)!;
    const coming = (amount: number, month: number) => ({
      billingDate: noon(month, 5),
      dueDate: noon(month, 25),
      principalAmount: amount,
      interestAmount: 0,
      feeAmount: 0,
    });

    await expect(
      updatePlan("p1", { name: "New", future: [coming(5000, 3)] }, database),
    ).rejects.toThrow("stay the same");
    await updatePlan(
      "p1",
      { name: "Phone", future: [coming(2000, 3), coming(2000, 4), coming(2000, 5)] },
      database,
    );

    const edited = getPlan("p1", database)!;
    expect(edited).toMatchObject({ name: "Phone", totalMonths: 4 });
    expect(edited.items[0]).toEqual(plan.items[0]);
    expect(edited.items.map((item) => item.number)).toEqual([1, 2, 3, 4]);
    expect(edited.payments).toHaveLength(1);
    expect(balanceOf(database)).toBe(-6000);
  });

  it("removes a plan without payments, keeping the purchase", async () => {
    const database = await setUp();
    clock(2, 10);
    postDueCharges(database);

    await removePlan("p1", database);

    expect(getPlan("p1", database)).toBeNull();
    expect(balanceOf(database)).toBe(-9000);
    await pay(database, "a", 500, "later");
    await expect(removePlan("p2", database)).rejects.toThrow("has payments");
  });

  it("holds its card until the installments are done", async () => {
    const database = await setUp();

    await expect(archiveWallet("card", database)).rejects.toThrow("active installments");
    await expect(deleteWallet("card", database)).rejects.toThrow();
    await settle(database, 0);
    await archiveWallet("card", database);
  });
});

describeWithSqlite("overview, completion and backups", () => {
  it("adds up active plans and lists the next payments", async () => {
    const database = await setUp();
    clock(3, 10);
    const overview = buildOverview(listPlans(undefined, database));

    expect(overview).toMatchObject({ remaining: 18400, monthly: 6200 });
    expect(overview.active).toHaveLength(2);
    expect(overview.upcoming).toHaveLength(3);
    expect(overview.upcoming[0].item.number).toBe(1);
  });

  it("completes a plan once every payment is paid, with its history", async () => {
    const database = await setUp();
    for (const [month, id] of [[2, "a"], [3, "b"], [4, "c"]] as const) {
      clock(month, 10);
      await pay(database, id, 3100);
    }

    expect(state(database)).toBe("completed");
    expect(getPlan("p1", database)!.summary).toMatchObject({ remaining: 0, paidCount: 3, paid: 9300 });
    expect(getPlan("p1", database)!.payments).toHaveLength(3);
    expect(state(database, "p2")).toBe("active");
  });

  it("survives a backup with its down payment and undo dates", async () => {
    const database = await setUp();
    await createNewPlan(
      {
        id: "p3",
        walletId: "card",
        name: "Laptop",
        interest: { type: "none" },
        scheduleType: "equal",
        billingMode: "statement",
        items: buildEqualSchedule({
          principal: 6000,
          interest: { type: "none" },
          dates: getStatementSchedule({ billingDay: 5, dueDay: 25, from: new Date(2027, 1, 1), count: 2 }),
        }).items,
        purchase: { id: "buy_p3", amount: 6000, categoryId: "cat_shopping", date: Date.now() },
        downPayment: { walletId: "cash", amount: 2000 },
      },
      database,
    );
    expect(balanceOf(database, "cash")).toBe(98000);
    await expect(deleteTransaction("p3_down", database)).rejects.toThrow("installment");
    await settle(database, 100);
    const to = createSqliteDatabase();

    replaceData(parseBackupJson(buildBackupJson(readData(database))).data, to);

    expect(getPlan("p3", to)!.downPayment).toBe(2000);
    await undoSettlement("p1", to);
    expect(state(to)).toBe("active");
  });
});

describeWithSqlite("editing a settlement", () => {
  const edit = (database: Database, amount: number, date = Date.now(), from = "cash", id = "edited") =>
    editSettlement({ planId: "p1", amount, date, transferId: id, sourceWalletId: from }, database);
  const rows = (database: Database) =>
    database
      .select()
      .from(transactions)
      .all()
      .map((row) => [row.type, row.amount, row.walletId, row.date])
      .sort();

  async function settled(amount: number) {
    clock(1, 10);
    const database = await setUp();
    database.insert(wallets).values({ id: "bank", name: "Bank", type: "debit", balance: 50000, ...stamps }).run();
    clock(2, 10);
    await pay(database, "a", 1000);
    await settle(database, amount);

    return database;
  }

  it.each([
    [2000, 9000],
    [9000, 8100],
    [8100, 0],
    [0, 2000],
  ])("ends the same as having settled for %i -> %i", async (first, second) => {
    const expected = await settled(second);
    const database = await settled(first);

    await edit(database, second);

    expect(snapshot(database)).toEqual(snapshot(expected));
    expect(rows(database)).toEqual(rows(expected));
    const paid = getPlan("p1", database)!.payments.filter((payment) => payment.isSettlement);
    expect(paid).toHaveLength(second ? 1 : 0);
    expect(getPlan("p1", database)!.payments.find((row) => row.transactionId === "a")!.applied).toBe(1000);
    expect(database.select().from(transactions).where(eq(transactions.id, "buy_p1")).get()!.amount).toBe(9000);
  });

  it("moves the money to another wallet and day", async () => {
    const database = await settled(8100);
    clock(2, 12);

    await edit(database, 8000, noon(2, 8), "bank");

    const plan = getPlan("p1", database)!;
    expect(plan.settledAt).toBe(noon(2, 8));
    expect(plan.settlementSourceId).toBe("bank");
    expect(balanceOf(database, "cash")).toBe(99000);
    expect(balanceOf(database, "bank")).toBe(42000);
    expect(balanceOf(database)).toBe(0);
  });

  it("drops the interest that the corrected day had not billed yet", async () => {
    const database = await settled(8100);
    clock(4, 10);

    await edit(database, 8100, noon(2, 10));

    expect(balanceOf(database)).toBe(0);
    expect(database.select().from(transactions).all().filter((row) => row.id.startsWith("p1_") && row.id.endsWith("_charge"))).toHaveLength(1);
  });

  it("can be corrected to a later day, adding what was billed by then", async () => {
    const database = await settled(8100);
    clock(3, 10);

    await edit(database, 8200, noon(3, 8));

    expect(balanceOf(database)).toBe(0);
    expect(getPlan("p1", database)!.summary.interest).toBe(200);
  });

  it("changes nothing when refused", async () => {
    const database = await settled(8100);
    const before = readData(database);

    await expect(edit(database, 999999)).rejects.toThrow();
    await expect(edit(database, 8100, noon(2, 1))).rejects.toThrow("later date");
    await expect(edit(database, 8100, noon(3, 1))).rejects.toThrow("future");
    expect(readData(database)).toEqual(before);
  });

  it("is only for a settled plan", async () => {
    const database = await setUp();
    clock(2, 10);
    await expect(edit(database, 100)).rejects.toThrow("no settlement to edit");
    await cancelPlan("p1", "keep", database);
    await expect(edit(database, 100)).rejects.toThrow("no settlement to edit");
  });

  it("keeps the earlier schedule for the preview", async () => {
    const database = await setUp();
    clock(2, 10);
    await pay(database, "a", 1000);
    const open = getPlan("p1", database)!.items.map((item) => [item.billingDate, item.waivedAmount, item.paid]);
    await settle(database, 500);

    expect(
      getPlan("p1", database)!.beforeSettlement.map((item) => [item.billingDate, item.waivedAmount, item.paid]),
    ).toEqual(open);
  });
});
