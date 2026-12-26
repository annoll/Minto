jest.mock("../../../../db/client", () => ({ db: {} }));
import { transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import {
  getSpendingByCategory,
  listBudgets,
  removeBudget,
  saveBudget,
} from "../budget-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

const at = (month: number, day: number) => new Date(2026, month, day, 12).getTime();
const now = at(11, 16);
const food = {
  id: "b1",
  categoryId: "cat_food",
  period: "month" as const,
  amount: 500000,
  repeats: true,
};

describeWithSqlite("budget service", () => {
  it("keeps a repeating budget in later months", async () => {
    const database = createSqliteDatabase();
    await saveBudget(food, now, database);

    const later = await listBudgets("month", at(14, 2), database);

    expect(later).toMatchObject([{ amount: 500000, repeats: true }]);
    expect(await listBudgets("week", now, database)).toEqual([]);
  });

  it("drops a one-time budget after its period", async () => {
    const database = createSqliteDatabase();
    await saveBudget({ ...food, repeats: false }, now, database);

    expect(await listBudgets("month", at(11, 31), database)).toHaveLength(1);
    expect(await listBudgets("month", at(12, 1), database)).toEqual([]);
  });

  it("changes the budget instead of adding a second one", async () => {
    const database = createSqliteDatabase();
    await saveBudget(food, at(10, 3), database);
    await saveBudget({ ...food, id: "b2", amount: 100, repeats: false }, now, database);

    expect(await listBudgets("month", now, database)).toMatchObject([
      { id: "b1", amount: 100, repeats: false },
    ]);
  });

  it("keeps weekly, monthly and yearly budgets apart", async () => {
    const database = createSqliteDatabase();
    await saveBudget(food, now, database);
    await saveBudget({ ...food, id: "b2", period: "week" }, now, database);
    await saveBudget({ ...food, id: "b3", period: "year" }, now, database);

    await removeBudget("cat_food", "month", now, database);

    expect(await listBudgets("month", now, database)).toEqual([]);
    expect(await listBudgets("week", now, database)).toHaveLength(1);
    expect(await listBudgets("year", now, database)).toHaveLength(1);
  });

  it("refuses an income category", async () => {
    const database = createSqliteDatabase();

    await expect(
      saveBudget({ ...food, categoryId: "cat_salary" }, now, database),
    ).rejects.toThrow("expense category");
  });

  it("adds up the expenses of the running period", async () => {
    const database = createSqliteDatabase();
    database
      .insert(wallets)
      .values({ id: "w", name: "w", type: "cash", balance: 0, createdAt: 1, updatedAt: 1 })
      .run();
    const expense = (id: string, amount: number, date: number) => ({
      id,
      type: "expense" as const,
      amount,
      walletId: "w",
      categoryId: "cat_food",
      date,
      createdAt: 1,
      updatedAt: 1,
    });
    database
      .insert(transactions)
      .values([
        expense("a", 100, at(11, 1)),
        expense("b", 250, at(11, 15)),
        expense("old", 999, at(10, 30)),
      ])
      .run();

    expect(await getSpendingByCategory("month", now, database)).toEqual({
      cat_food: 350,
    });
    expect(await getSpendingByCategory("week", now, database)).toEqual({
      cat_food: 250,
    });
  });
});
