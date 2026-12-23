jest.mock("../../../../db/client", () => ({ db: {} }));
import { sql } from "drizzle-orm";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { goalContributions, goals } from "../../../../db/schema";
import {
  addGoalEntry,
  deleteGoalEntry,
  editGoalEntry,
} from "../goal-contribution-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

const entry = {
  id: "entry-1",
  goalId: "goal-1",
  type: "contribution" as const,
  amount: 5000,
  date: 100,
};

/** A goal with one saved entry, on a real database. */
async function setup() {
  const database = createSqliteDatabase();

  database
    .insert(goals)
    .values({
      id: "goal-1",
      name: "Emergency Fund",
      targetAmount: 10000,
      icon: "wallet",
      color: "#16A36A",
      createdAt: 1,
      updatedAt: 1,
    })
    .run();
  await addGoalEntry(entry, database);

  const entries = () => database.select().from(goalContributions).all();
  // Makes the second write of each operation fail, after the first succeeded.
  const breakGoalUpdates = () =>
    database.run(
      sql`CREATE TRIGGER fail_goal BEFORE UPDATE ON goals BEGIN SELECT RAISE(ABORT, 'boom'); END`,
    );

  return { database, entries, breakGoalUpdates };
}

describeWithSqlite("goal entries on a real database", () => {
  it("saves the entry and the goal status together", async () => {
    const { database, entries } = await setup();

    await addGoalEntry({ ...entry, id: "entry-2" }, database);

    expect(entries()).toHaveLength(2);
    expect(database.select().from(goals).get()?.status).toBe("completed");
  });

  it.each([
    ["adding", (db: any) => addGoalEntry({ ...entry, id: "entry-2" }, db)],
    ["editing", (db: any) => editGoalEntry("entry-1", { ...entry, amount: 9000 }, db)],
    ["deleting", (db: any) => deleteGoalEntry("entry-1", db)],
  ])("changes nothing when %s fails halfway", async (_name, run) => {
    const { database, entries, breakGoalUpdates } = await setup();
    const before = entries();
    breakGoalUpdates();

    await expect(run(database)).rejects.toThrow();

    expect(entries()).toEqual(before);
  });
});
