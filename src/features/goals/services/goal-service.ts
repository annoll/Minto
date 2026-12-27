import { asc, desc, eq, ne } from "drizzle-orm";
import { db } from "../../../db/client";
import { goalContributions, goals } from "../../../db/schema";
import { getGoalIcon } from "../data/goal-icons";
import { calculateGoalBalance, calculateGoalStatus } from "../utils/goal-calculations";
import { GoalRuleError } from "../utils/goal-rule-error";
import { getGoalWallet, moveWalletBalance, walletDelta } from "./goal-wallet";

type GoalDatabase = typeof db;

export type GoalInput = {
  name: string;
  /** Integer centavos. */
  targetAmount: number;
  targetDate: number | null;
  icon: string;
  walletId: string | null;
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
    walletId: input.walletId,
  };
}

export async function createGoal(
  id: string,
  input: GoalInput,
  database: GoalDatabase = db,
) {
  checkInput(input);

  database.transaction((tx) => {
    if (input.walletId) getGoalWallet(tx, input.walletId);

    const now = Date.now();
    tx.insert(goals)
      .values({ id, ...toRow(input), createdAt: now, updatedAt: now })
      .run();
  });
}

/**
 * Saves a goal. The wallet link only changes while nothing is saved, so money
 * can't go back to a wallet it never came from.
 */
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

    if (input.walletId !== goal.walletId) {
      if (saved > 0) {
        throw new GoalRuleError("Withdraw everything before changing the wallet.");
      }
      if (input.walletId) getGoalWallet(tx, input.walletId);
    }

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

/** Deletes a goal and its entries. Money taken from a wallet goes back to it. */
export async function deleteGoal(id: string, database: GoalDatabase = db) {
  database.transaction((tx) => {
    const entries = tx
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.goalId, id))
      .all();
    const changes = new Map<string, number>();

    for (const entry of entries) {
      if (!entry.walletId) continue;
      changes.set(entry.walletId, (changes.get(entry.walletId) ?? 0) - walletDelta(entry));
    }

    const now = Date.now();
    for (const [walletId, delta] of changes) {
      moveWalletBalance(tx, walletId, delta, now);
    }

    tx.delete(goalContributions).where(eq(goalContributions.goalId, id)).run();
    tx.delete(goals).where(eq(goals.id, id)).run();
  });
}
