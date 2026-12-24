jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { transactions, wallets } from "../../../../db/schema";
import { createEntry, listCategories } from "../transaction-service";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";

const describeWithSqlite = sqlite ? describe : describe.skip;

function setup() {
  const database = createSqliteDatabase();
  const wallet = (id: string, balance: number, extra = {}) => ({
    id,
    name: id,
    type: "ewallet" as "ewallet" | "credit",
    balance,
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  });

  database
    .insert(wallets)
    .values([
      wallet("gcash", 10000),
      wallet("old", 10000, { isArchived: true }),
      wallet("card", -2000, {
        type: "credit",
        creditSubtype: "credit_card",
        creditLimit: 5000,
      }),
    ])
    .run();

  const balanceOf = (id: string) =>
    database.select().from(wallets).where(eq(wallets.id, id)).get()!.balance;
  const recorded = () => database.select().from(transactions).all();

  return { database, balanceOf, recorded };
}

const expense = {
  id: "t1",
  type: "expense" as const,
  amount: 2500,
  walletId: "gcash",
  categoryId: "cat_food",
  date: 1000,
};

describeWithSqlite("createEntry", () => {
  it("records an expense and lowers the balance", async () => {
    const { database, balanceOf, recorded } = setup();

    await createEntry({ ...expense, note: "  lunch " }, database);

    expect(balanceOf("gcash")).toBe(7500);
    expect(recorded()).toEqual([
      expect.objectContaining({ type: "expense", amount: 2500, note: "lunch", date: 1000 }),
    ]);
  });

  it("records income and raises the balance", async () => {
    const { database, balanceOf } = setup();

    await createEntry({ ...expense, type: "income", categoryId: "cat_salary" }, database);

    expect(balanceOf("gcash")).toBe(12500);
  });

  it("allows spending the whole balance", async () => {
    const { database, balanceOf } = setup();

    await createEntry({ ...expense, amount: 10000 }, database);

    expect(balanceOf("gcash")).toBe(0);
  });

  it("raises what is owed on a card, even past its limit", async () => {
    const { database, balanceOf } = setup();

    await createEntry({ ...expense, walletId: "card", amount: 9000 }, database);

    expect(balanceOf("card")).toBe(-11000);
  });

  it.each([
    ["more than the balance", { amount: 10001 }],
    ["a zero amount", { amount: 0 }],
    ["a fraction of a centavo", { amount: 1.5 }],
    ["an archived wallet", { walletId: "old" }],
    ["a missing wallet", { walletId: "nope" }],
    ["a category of the other type", { categoryId: "cat_salary" }],
    ["income on a card", { type: "income" as const, categoryId: "cat_salary", walletId: "card" }],
  ])("rejects %s and changes nothing", async (_name, change) => {
    const { database, balanceOf, recorded } = setup();

    await expect(createEntry({ ...expense, ...change }, database)).rejects.toThrow();

    expect(balanceOf("gcash")).toBe(10000);
    expect(balanceOf("card")).toBe(-2000);
    expect(recorded()).toEqual([]);
  });

  it("rolls the balance back when saving the record fails", async () => {
    const { database, balanceOf } = setup();
    await createEntry(expense, database);

    await expect(createEntry(expense, database)).rejects.toThrow();

    expect(balanceOf("gcash")).toBe(7500);
  });
});

describeWithSqlite("listCategories", () => {
  it("lists only the asked type, in seeded order", async () => {
    const { database } = setup();

    const expenses = await listCategories("expense", database);
    const income = await listCategories("income", database);

    expect(expenses).toHaveLength(9);
    expect(income).toHaveLength(6);
    expect(expenses[0].name).toBe("Food");
    expect(income[0].name).toBe("Salary");
  });
});
