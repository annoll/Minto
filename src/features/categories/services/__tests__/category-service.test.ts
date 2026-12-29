jest.mock("../../../../db/client", () => ({ db: {} }));
import { budgets, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { saveBudget } from "../../../budgets/services/budget-service";
import {
  createEntry,
  listCategories,
  listTransactions,
  updateTransaction,
} from "../../../transactions/services/transaction-service";
import {
  createCategory,
  createSubcategory,
  getCategory,
  listSubcategories,
  renameSubcategory,
  setSubcategoryHidden,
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
    await expect(add("pets")).rejects.toThrow("already used");
    await expect(add("food")).rejects.toThrow("already used");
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

const vet = { id: "sub_vet", parentId: "cat_pets", name: "Vet" };

describeWithSqlite("subcategories", () => {
  it("belongs to its parent and has no look of its own", async () => {
    const database = await setUp();
    await createSubcategory(vet, database);
    await createSubcategory({ id: "sub_food", parentId: "cat_food", name: "Vet" }, database);

    // By id: both can be created within the same millisecond.
    const saved = await listSubcategories("expense", database);
    expect(saved.sort((x, y) => y.id.localeCompare(x.id))).toMatchObject([
      { id: "sub_vet", parentCategoryId: "cat_pets", type: "expense", icon: null },
      { id: "sub_food", parentCategoryId: "cat_food" },
    ]);
    // Not offered as a category, and its name is still free for one.
    expect(await names(database)).not.toContain("Vet");
    await createCategory({ ...pets, id: "cat_vet", name: "Vet" }, database);
  });

  it("refuses a repeated name or a second level", async () => {
    const database = await setUp();
    await createSubcategory(vet, database);

    await expect(
      createSubcategory({ ...vet, id: "sub_2", name: "vet" }, database),
    ).rejects.toThrow("already used");
    await expect(
      createSubcategory({ id: "sub_3", parentId: "sub_vet", name: "Shots" }, database),
    ).rejects.toThrow("no longer exists");
    await renameSubcategory("sub_vet", "Clinic", database);
    expect(await getCategory("sub_vet", database)).toMatchObject({ name: "Clinic" });
  });

  it("is saved with a transaction and kept after hiding", async () => {
    const database = await setUp();
    await createSubcategory(vet, database);
    await spendOnPets(database);
    const change = {
      id: "t1",
      type: "expense" as const,
      amount: 500,
      walletId: "w1",
      categoryId: "cat_pets",
      date: Date.now(),
      note: "",
    };

    await updateTransaction({ ...change, subcategoryId: "sub_vet" }, database);
    await setSubcategoryHidden("sub_vet", true, database);
    // Editing something else keeps the hidden one it already had.
    await updateTransaction({ ...change, amount: 600 }, database);

    expect(await listTransactions(undefined, database)).toMatchObject([
      { categoryName: "Pets", subcategoryName: "Vet", subcategoryId: "sub_vet" },
    ]);

    // Moving to another category drops it.
    await updateTransaction({ ...change, categoryId: "cat_food" }, database);
    expect(await listTransactions(undefined, database)).toMatchObject([
      { categoryName: "Food", subcategoryName: null },
    ]);
  });

  it("is only accepted under its own parent, while in use", async () => {
    const database = await setUp();
    await createSubcategory(vet, database);
    await spendOnPets(database);
    const add = (categoryId: string) =>
      createEntry(
        {
          id: "t2",
          type: "expense",
          amount: 100,
          walletId: "w1",
          categoryId,
          subcategoryId: "sub_vet",
          date: Date.now(),
        },
        database,
      );

    await expect(add("cat_food")).rejects.toThrow("subcategory");
    await setSubcategoryHidden("sub_vet", true, database);
    await expect(add("cat_pets")).rejects.toThrow("subcategory");
    await setSubcategoryHidden("sub_vet", false, database);
    await add("cat_pets");
  });

  it("goes with its parent when that one is deleted", async () => {
    const database = await setUp();
    await createSubcategory(vet, database);

    await removeCategory("cat_pets", database);

    expect(await listSubcategories("expense", database)).toEqual([]);
  });
});
