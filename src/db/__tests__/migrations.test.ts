import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";

import { categories, transactions, wallets } from "../schema";
import { createSqliteDatabase, readMigrations, sqlite } from "./sqlite-database";

const describeWithSqlite = sqlite ? describe : describe.skip;

/** A phone that already has data from before adjustments and categories. */
async function setupOldDatabase() {
  const database = createSqliteDatabase({ migrated: false });
  await migrate(database, readMigrations(1));

  for (const id of ["gcash", "maya"]) {
    database
      .insert(wallets)
      .values({ id, name: id, type: "ewallet", balance: 5000, createdAt: 1, updatedAt: 1 })
      .run();
  }
  database.run(sql`
    INSERT INTO transactions (id, type, amount, wallet_id, destination_wallet_id, note, date, created_at, updated_at)
    VALUES ('t1', 'transfer', 700, 'gcash', 'maya', 'keep me', 2, 3, 4)
  `);

  return database;
}

const record = (values: Partial<typeof transactions.$inferInsert>) => ({
  id: "n1",
  type: "adjustment" as const,
  amount: -100,
  walletId: "gcash",
  date: 1,
  createdAt: 1,
  updatedAt: 1,
  ...values,
});

describeWithSqlite("upgrading a database that has data", () => {
  it("keeps wallets and transactions", async () => {
    const database = await setupOldDatabase();
    const before = database.select().from(transactions).all();

    await migrate(database, readMigrations());

    expect(database.select().from(transactions).all()).toEqual(before);
    expect(database.select().from(wallets).all()).toHaveLength(2);
  });

  it("adds the default categories once", async () => {
    const database = await setupOldDatabase();

    await migrate(database, readMigrations());
    await migrate(database, readMigrations());

    const rows = database.select().from(categories).orderBy(categories.createdAt).all();
    const namesOf = (type: "income" | "expense") =>
      rows.filter((row) => row.type === type).map((row) => row.name);

    expect(namesOf("expense")).toEqual([
      "Food", "Transport", "Shopping", "Bills", "Health", "Fun", "Education", "Care", "Other",
    ]);
    expect(namesOf("income")).toEqual([
      "Salary", "Freelance", "Allowance", "Bonus", "Commission", "Other",
    ]);
    expect(rows.every((row) => row.isDefault && !row.isHidden)).toBe(true);
  });

  it("only allows a signed amount on adjustments, with no category", async () => {
    const database = await setupOldDatabase();
    await migrate(database, readMigrations());
    const insert = (values: Parameters<typeof record>[0]) => () =>
      database.insert(transactions).values(record(values)).run();

    expect(insert({})).not.toThrow();
    expect(insert({ id: "n2", amount: 0 })).toThrow();
    expect(insert({ id: "n3", categoryId: "cat_food" })).toThrow();
    expect(insert({ id: "n4", type: "expense", categoryId: "cat_food" })).toThrow();
    expect(insert({ id: "n5", type: "expense", categoryId: "cat_food", amount: 100 })).not.toThrow();
  });
});

describeWithSqlite("an install that already had the first categories", () => {
  it("gets the grid icon on both Other categories", async () => {
    const database = createSqliteDatabase({ migrated: false });
    await migrate(database, readMigrations(3));

    await migrate(database, readMigrations());

    const others = database.select().from(categories).all().filter((row) => row.name === "Other");
    expect(others.map((row) => row.icon)).toEqual(["grid", "grid"]);
  });
});

describeWithSqlite("default category colors", () => {
  it("gives every category a color", () => {
    const rows = createSqliteDatabase().select().from(categories).all();
    const colorOf = Object.fromEntries(rows.map((row) => [row.id, row.color]));

    expect(rows.every((row) => /^#[0-9A-F]{6}$/.test(row.color ?? ""))).toBe(true);
    expect(colorOf).toMatchObject({
      cat_food: "#F97316",
      cat_shopping: "#EC4899",
      cat_bills: "#EAB308",
      cat_health: "#EF4444",
      cat_fun: "#8B5CF6",
      cat_education: "#6366F1",
      cat_care: "#14B8A6",
      cat_bonus: "#F59E0B",
      cat_other_expense: "#64748B",
      cat_other_income: "#64748B",
    });
  });
});
