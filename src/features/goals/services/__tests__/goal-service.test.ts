jest.mock("../../../../db/client", () => ({ db: {} }));
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { addGoalEntry } from "../goal-contribution-service";
import { createGoal, deleteGoal, getGoal, listGoals, updateGoal } from "../goal-service";
import { getTopGoals } from "../../utils/goal-calculations";

const describeSqlite = sqlite ? describe : describe.skip;

const input = { name: " Japan ", targetAmount: 10_000, targetDate: null, icon: "airplane" };

async function setup() {
  const database = createSqliteDatabase();
  await createGoal("goal", input, database);
  await addGoalEntry(
    { id: "a", goalId: "goal", type: "contribution", amount: 3000, date: 1 },
    database,
  );

  return database;
}

describeSqlite("goals", () => {
  it("lists a goal with its color and what it has saved", async () => {
    const database = await setup();

    expect((await listGoals(database))[0]).toMatchObject({
      name: "Japan",
      saved: 3000,
      color: "#2F86D6",
    });
  });

  it("completes a goal when its target is lowered to what is saved", async () => {
    const database = await setup();

    await updateGoal("goal", { ...input, targetAmount: 3000 }, database);
    expect((await getGoal("goal", database))?.status).toBe("completed");
  });

  it("deletes a goal and its entries", async () => {
    const database = await setup();

    await deleteGoal("goal", database);
    expect(await getGoal("goal", database)).toBeUndefined();
    expect(await listGoals(database)).toHaveLength(0);
  });
});

describe("getTopGoals", () => {
  it("puts the closest unreached goals first and reached ones last", () => {
    const goals = [
      { id: "done", saved: 100, targetAmount: 100 },
      { id: "low", saved: 10, targetAmount: 100 },
      { id: "near", saved: 80, targetAmount: 100 },
    ];

    expect(getTopGoals(goals, 2).map((goal) => goal.id)).toEqual(["near", "low"]);
    expect(getTopGoals(goals, 3).map((goal) => goal.id)).toEqual(["near", "low", "done"]);
  });
});
