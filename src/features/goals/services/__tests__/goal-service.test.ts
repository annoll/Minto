jest.mock("../../../../db/client", () => ({ db: {} }));
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { wallets } from "../../../../db/schema";
import { addGoalEntry, deleteGoalEntry } from "../goal-contribution-service";
import { createGoal, deleteGoal, getGoal, listGoals, updateGoal } from "../goal-service";

const describeSqlite = sqlite ? describe : describe.skip;

const input = {
  name: "Japan",
  targetAmount: 10_000,
  targetDate: null,
  icon: "airplane",
  walletId: "cash" as string | null,
};

async function setup(walletId: string | null = "cash") {
  const db = createSqliteDatabase();
  await db.insert(wallets).values({
    id: "cash",
    name: "Cash",
    type: "cash",
    startingBalance: 5000,
    balance: 5000,
    createdAt: 1,
    updatedAt: 1,
  });
  await createGoal("goal", { ...input, walletId }, db);
  const balance = async () => (await db.select().from(wallets))[0].balance;
  const add = (id: string, type: "contribution" | "withdrawal", amount: number) =>
    addGoalEntry(
      { id, goalId: "goal", walletId, type, amount, date: 1 },
      db,
    );

  return { database: db, balance, add };
}

describeSqlite("goals linked to a wallet", () => {
  it("takes money from the wallet and gives it back", async () => {
    const { database, balance, add } = await setup();

    await add("a", "contribution", 3000);
    expect(await balance()).toBe(2000);
    await add("b", "withdrawal", 1000);
    expect(await balance()).toBe(3000);
    await deleteGoalEntry("b", database);
    expect(await balance()).toBe(2000);
    expect((await getGoal("goal", database))?.saved).toBe(3000);
  });

  it("changes nothing when the wallet is short", async () => {
    const { database, balance, add } = await setup();

    await expect(add("a", "contribution", 5001)).rejects.toThrow("Not enough money in Cash.");
    expect(await balance()).toBe(5000);
    expect((await getGoal("goal", database))?.entries).toHaveLength(0);
  });

  it("returns the money when the goal is deleted", async () => {
    const { database, balance, add } = await setup();

    await add("a", "contribution", 3000);
    await deleteGoal("goal", database);
    expect(await balance()).toBe(5000);
    expect(await listGoals(database)).toHaveLength(0);
  });

  it("keeps the link while something is saved", async () => {
    const { database, add } = await setup();

    await add("a", "contribution", 3000);
    await expect(
      updateGoal("goal", { ...input, walletId: null }, database),
    ).rejects.toThrow("Withdraw everything");
    await add("b", "withdrawal", 3000);
    await updateGoal("goal", { ...input, walletId: null }, database);
    expect((await getGoal("goal", database))?.walletId).toBeNull();
  });

  it("keeps entries made before the link changed", async () => {
    const { database, balance, add } = await setup();

    await add("a", "contribution", 3000);
    await add("b", "withdrawal", 3000);
    await updateGoal("goal", { ...input, walletId: null }, database);
    await expect(deleteGoalEntry("b", database)).rejects.toThrow("wallet link changed");
    expect(await balance()).toBe(5000);
  });

  it("refuses money that skips the linked wallet", async () => {
    const { database, balance } = await setup();

    await expect(
      addGoalEntry(
        { id: "a", goalId: "goal", type: "contribution", amount: 1000, date: 1 },
        database,
      ),
    ).rejects.toThrow("wallet link changed");
    expect(await balance()).toBe(5000);
  });

  it("leaves wallets alone without a link", async () => {
    const { database, balance, add } = await setup(null);

    await add("a", "contribution", 9000);
    expect(await balance()).toBe(5000);
    expect((await listGoals(database))[0]).toMatchObject({ saved: 9000, color: "#2F86D6" });
  });
});
