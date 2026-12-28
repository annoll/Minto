import { asc, desc, eq, ne } from "drizzle-orm";
import { db } from "../../../db/client";
import { goalContributions, goals } from "../../../db/schema";
import { getGoalIcon } from "../data/goal-icons";
import { calculateGoalBalance, calculateGoalStatus } from "../utils/goal-calculations";
import { GoalRuleError } from "../utils/goal-rule-error";

type GoalDatabase = typeof db;

export type GoalInput = {
  name: string;
  /** Integer centavos. */
  targetAmount: number;
  targetDate: number | null;
  icon: string;
};

/** The goals that aren't archived, oldest first, with what each has saved. */
export async function listGoals(database: GoalDatabase = db) {
  const [rows, entries] = await Promise.all([
    database
      .select()
      .from(goals)
      .where(ne(goals.status, "archived"))
      .orderBy(asc(goals.createdAt)),
    database.select().from(goalContributions),
  ]);

  return rows.map((goal) => ({
    ...goal,
    saved: calculateGoalBalance(entries.filter((entry) => entry.goalId === goal.id)),
  }));
}

/** One goal and its entries, newest first. Undefined if there is none. */
export async function getGoal(id: string, database: GoalDatabase = db) {
  const [rows, entries] = await Promise.all([
    database.select().from(goals).where(eq(goals.id, id)),
    database
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.goalId, id))
      .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt)),
  ]);
  const goal = rows[0];

  return goal && { ...goal, saved: calculateGoalBalance(entries), entries };
}

function checkInput(input: GoalInput) {
  if (!input.name.trim()) throw new GoalRuleError("Give your goal a name.");
  if (!Number.isSafeInteger(input.targetAmount) || input.targetAmount <= 0) {
    throw new GoalRuleError("Set a target amount.");
  }
}

function toRow(input: GoalInput) {
  const { icon, color } = getGoalIcon(input.icon);

  return {
    name: input.name.trim(),
    targetAmount: input.targetAmount,
    targetDate: input.targetDate,
    icon,
    color,
  };
}

export async function createGoal(
  id: string,
  input: GoalInput,
  database: GoalDatabase = db,
) {
  checkInput(input);

  const now = Date.now();
  await database.insert(goals).values({ id, ...toRow(input), createdAt: now, updatedAt: now });
}

export async function updateGoal(
  id: string,
  input: GoalInput,
  database: GoalDatabase = db,
) {
  checkInput(input);

  database.transaction((tx) => {
    const goal = tx.select().from(goals).where(eq(goals.id, id)).get();
    if (!goal) throw new GoalRuleError("Goal not found.");

    const saved = calculateGoalBalance(
      tx.select().from(goalContributions).where(eq(goalContributions.goalId, id)).all(),
    );

    tx.update(goals)
      .set({
        ...toRow(input),
        status: calculateGoalStatus(saved, input.targetAmount, goal.status),
        updatedAt: Date.now(),
      })
      .where(eq(goals.id, id))
      .run();
  });
}

/** Deletes a goal and its entries. */
export async function deleteGoal(id: string, database: GoalDatabase = db) {
  database.transaction((tx) => {
    tx.delete(goalContributions).where(eq(goalContributions.goalId, id)).run();
    tx.delete(goals).where(eq(goals.id, id)).run();
  });
}
