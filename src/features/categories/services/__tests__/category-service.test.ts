jest.mock("../../../../db/client", () => ({ db: {} }));
import { budgets, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { saveBudget } from "../../../budgets/services/budget-service";
import {
  createEntry,
  listCategories,
  listTransactions,
} from "../../../transactions/services/transaction-service";
import {
  createCategory,
  getCategory,
  removeCategory,
  updateCategory,
} from "../category-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

const pets = {
  id: "cat_pets",
  type: "expense" as const,
  name: " Pets ",
  icon: "paw",
  color: "#F97316",
};

async function setUp() {
  const database = createSqliteDatabase();
  await createCategory(pets, database);
  return database;
}

async function spendOnPets(database: Awaited<ReturnType<typeof setUp>>) {
  await database.insert(wallets).values({
    id: "w1",
    name: "Cash",
    type: "cash",
    balance: 10000,
    createdAt: 1,
    updatedAt: 1,
  });
  await createEntry(
    {
      id: "t1",
      type: "expense",
      amount: 500,
      walletId: "w1",
      categoryId: "cat_pets",
      date: Date.now(),
    },
    database,
  );
}

const names = async (database: Awaited<ReturnType<typeof setUp>>) =>
  (await listCategories("expense", database)).map((category) => category.name);

describeWithSqlite("category service", () => {
  it("adds a category before Other", async () => {
    const database = await setUp();

    expect((await names(database)).slice(-2)).toEqual(["Pets", "Other"]);
  });

  it("refuses an empty, long or repeated name", async () => {
    const database = await setUp();
    const add = (name: string) =>
      createCategory({ ...pets, id: "cat_new", name }, database);

    await expect(add("  ")).rejects.toThrow("name");
    await expect(add("x".repeat(21))).rejects.toThrow("20");
    await expect(add("pets")).rejects.toThrow("already");
    await expect(add("food")).rejects.toThrow("already");
  });

  it("renames a category, but not a built-in one", async () => {
    const database = await setUp();

    await updateCategory("cat_pets", { ...pets, name: "Dogs" }, database);

    expect(await getCategory("cat_pets", database)).toMatchObject({ name: "Dogs" });
    await expect(updateCategory("cat_food", pets, database)).rejects.toThrow("Built-in");
    await expect(removeCategory("cat_food", database)).rejects.toThrow("Built-in");
  });

  it("deletes an unused category and its budgets", async () => {
    const database = await setUp();
    await saveBudget(
      { id: "b1", categoryId: "cat_pets", period: "month", amount: 100, repeats: true },
      Date.now(),
      database,
    );

    await removeCategory("cat_pets", database);

    expect(await getCategory("cat_pets", database)).toBeUndefined();
    expect(await database.select().from(budgets)).toEqual([]);
  });

  it("only hides a used category, so its transactions keep the name", async () => {
    const database = await setUp();
    await spendOnPets(database);

    await removeCategory("cat_pets", database);

    expect(await names(database)).not.toContain("Pets");
    expect(await listTransactions(undefined, database)).toMatchObject([
      { categoryName: "Pets" },
    ]);
    // Still offered to the entry that has it, and its name is free again.
    const kept = await listCategories("expense", database, { keepId: "cat_pets" });
    expect(kept.map((category) => category.id)).toContain("cat_pets");
    await createCategory({ ...pets, id: "cat_pets_2" }, database);
  });
});
