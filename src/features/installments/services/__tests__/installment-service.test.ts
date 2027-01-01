jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { categories, transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { readData } from "../../../data-management/services/data-service";
import { deleteTransaction } from "../../../transactions/services/transaction-service";
import { buildEqualSchedule } from "../../utils/schedule";
import { getMonthlySchedule } from "../../utils/schedule-dates";
import type { Interest } from "../../utils/types";
import { FEES_CATEGORY_ID } from "../fees-category";
import {
  createExistingPlan,
  createNewPlan,
  type ExistingPlanInput,
  type NewPlanInput,
} from "../installment-service";
import { getPlan } from "../plan-queries";

const describeWithSqlite = sqlite ? describe : describe.skip;
const stamps = { createdAt: 1, updatedAt: 1 };
const today = new Date();
const monthsAway = (months: number) =>
  new Date(today.getFullYear(), today.getMonth() + months, 15);

function setUp(balance = 0) {
  const database = createSqliteDatabase();
  database
    .insert(wallets)
    .values([
      { id: "card", name: "Card", type: "credit", creditSubtype: "credit_card", billingDay: 5, balance, ...stamps },
      { id: "later", name: "PayLater", type: "credit", creditSubtype: "bnpl", balance: 0, ...stamps },
      { id: "cash", name: "Cash", type: "cash", balance: 5000, ...stamps },
    ])
    .run();

  return database;
}

type Database = ReturnType<typeof setUp>;
const balanceOf = (database: Database, id = "card") =>
  database.select().from(wallets).where(eq(wallets.id, id)).get()!.balance;
const entries = (database: Database) => database.select().from(transactions).all();

const interest: Interest = { type: "fixed", amount: 300 };
const schedule = (principal: number, from = 1) =>
  buildEqualSchedule({ principal, interest, dates: getMonthlySchedule(monthsAway(from), 3) }).items;

const newPlan: NewPlanInput = {
  id: "p1",
  walletId: "card",
  name: "Phone",
  interest,
  scheduleType: "equal",
  billingMode: "statement",
  items: schedule(9000),
  purchase: { id: "buy", amount: 9000, categoryId: "cat_shopping", date: Date.now() },
};
// The first payment was billed last month.
const existingPlan: ExistingPlanInput = {
  id: "p2",
  walletId: "card",
  name: "Laptop",
  interest,
  scheduleType: "equal",
  billingMode: "own_dates",
  items: schedule(6000, -1),
  totalMonths: 3,
  includedInUsedCredit: false,
};

describeWithSqlite("createNewPlan", () => {
  it("records the purchase in full, and no interest yet", async () => {
    const database = setUp();

    await createNewPlan(newPlan, database);

    expect(balanceOf(database)).toBe(-9000);
    expect(entries(database).map((entry) => [entry.id, entry.amount])).toEqual([["buy", 9000]]);
    const plan = await getPlan("p1", database);
    expect(plan).toMatchObject({ purchaseTransactionId: "buy", principalAmount: 9000, interestValue: 300 });
    expect(plan!.items.map((item) => [item.principalAmount, item.interestAmount])).toEqual(
      Array(3).fill([3000, 100]),
    );
  });

  it("links a recorded purchase once, without a second expense", async () => {
    const database = setUp();
    await createNewPlan(newPlan, database);
    database.insert(transactions)
      .values({ id: "old", type: "expense", amount: 9000, walletId: "card", categoryId: "cat_food", date: 1, ...stamps })
      .run();
    database.update(wallets).set({ balance: -18000 }).where(eq(wallets.id, "card")).run();

    await createNewPlan({ ...newPlan, id: "p3", purchase: { transactionId: "old" } }, database);

    expect(entries(database)).toHaveLength(2);
    expect(balanceOf(database)).toBe(-18000);
    for (const transactionId of ["old", "buy"]) {
      await expect(
        createNewPlan({ ...newPlan, id: "p4", purchase: { transactionId } }, database),
      ).rejects.toThrow("already belongs");
    }
  });

  it("charges an upfront fee to Fees & Interest", async () => {
    const database = setUp();

    await createNewPlan({ ...newPlan, upfrontFee: 250 }, database);

    expect(balanceOf(database)).toBe(-9250);
    expect(entries(database).find((entry) => entry.id === "p1_fee")).toMatchObject({
      amount: 250,
      categoryId: FEES_CATEGORY_ID,
    });
  });

  it("uses the user's own Fees & Interest category", async () => {
    const database = setUp();
    database.insert(categories)
      .values({ id: "mine", name: "fees & interest", type: "expense", ...stamps })
      .run();

    await createNewPlan({ ...newPlan, upfrontFee: 250 }, database);

    expect(entries(database).find((entry) => entry.id === "p1_fee")?.categoryId).toBe("mine");
    expect(database.select().from(categories).where(eq(categories.id, FEES_CATEGORY_ID)).get()).toBeUndefined();
  });

  it("works for PayLater on its own dates", async () => {
    const database = setUp();

    await createNewPlan({ ...newPlan, walletId: "later", billingMode: "own_dates" }, database);

    expect(balanceOf(database, "later")).toBe(-9000);
  });

  it("refuses the same plan twice", async () => {
    const database = setUp();
    await createNewPlan(newPlan, database);
    const before = readData(database);

    await expect(createNewPlan(newPlan, database)).rejects.toThrow("already saved");

    expect(readData(database)).toEqual(before);
  });

  it.each([
    ["a cash wallet", { walletId: "cash" }],
    ["PayLater without a billing day on statements", { walletId: "later" }],
    ["no name", { name: " " }],
    ["no payments", { items: [] }],
    ["principal that isn't the price", { items: schedule(8000) }],
    ["interest on a plan without it", { interest: { type: "none" as const } }],
    ["payments out of order", { items: [...schedule(9000)].reverse() }],
    ["a negative fee", { upfrontFee: -1 }],
    ["billing before the purchase", { items: schedule(9000, -2) }],
  ])("refuses %s and writes nothing", async (_, change) => {
    const database = setUp();
    const before = readData(database);

    await expect(createNewPlan({ ...newPlan, ...change }, database)).rejects.toThrow();

    expect(readData(database)).toEqual(before);
  });

  it("rolls back the purchase when a later write fails", async () => {
    const database = setUp();
    // Takes the id the fee would use.
    database.insert(transactions)
      .values({ id: "p1_fee", type: "adjustment", amount: 1, walletId: "cash", date: 1, ...stamps })
      .run();
    const before = readData(database);

    await expect(createNewPlan({ ...newPlan, upfrontFee: 250 }, database)).rejects.toThrow();

    expect(readData(database)).toEqual(before);
  });
});

describeWithSqlite("createExistingPlan", () => {
  it("adds principal and billed interest by adjustment, not as an expense", async () => {
    const database = setUp(-1000);

    await createExistingPlan(existingPlan, database);

    expect(balanceOf(database)).toBe(-7100);
    expect(entries(database)).toMatchObject([{ id: "p2_opening", type: "adjustment", amount: -6100 }]);
    await expect(deleteTransaction("p2_opening", database)).rejects.toThrow("installment");
  });

  it("changes no balance when the used credit already has it", async () => {
    const database = setUp(-7000);

    await createExistingPlan({ ...existingPlan, includedInUsedCredit: true }, database);

    expect(balanceOf(database)).toBe(-7000);
    expect(entries(database)).toEqual([]);
  });

  it("won't count the same used credit for two plans", async () => {
    const database = setUp(-7000);
    const included = { ...existingPlan, includedInUsedCredit: true };
    await createExistingPlan(included, database);

    await expect(
      createExistingPlan({ ...included, id: "p5", name: "TV" }, database),
    ).rejects.toThrow("doesn't cover");
  });

  it("refuses the same debt again under a new id", async () => {
    const database = setUp();
    await createExistingPlan(existingPlan, database);
    const before = readData(database);

    await expect(createExistingPlan(existingPlan, database)).rejects.toThrow("already saved");
    await expect(
      createExistingPlan({ ...existingPlan, id: "p5", name: "laptop" }, database),
    ).rejects.toThrow("already added");

    expect(readData(database)).toEqual(before);
  });

  it("refuses more payments than months", async () => {
    await expect(
      createExistingPlan({ ...existingPlan, totalMonths: 2 }, setUp()),
    ).rejects.toThrow("more payments");
  });

  it("rolls back when the adjustment can't be saved", async () => {
    const database = setUp();
    database.insert(transactions)
      .values({ id: "p2_opening", type: "adjustment", amount: 1, walletId: "cash", date: 1, ...stamps })
      .run();
    const before = readData(database);

    await expect(createExistingPlan(existingPlan, database)).rejects.toThrow();

    expect(readData(database)).toEqual(before);
  });
});
