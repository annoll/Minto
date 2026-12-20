import { eq } from "drizzle-orm";
import { db } from "../../../db/client";

 type GoalDatabase = typeof db;
import { goals, goalContributions } from "../../../db/schema";
import {
  calculateGoalBalance,
  calculateGoalStatus,
  canWithdraw,
} from "../utils/goal-calculations";

export type GoalEntryInput = {
  id: string;
  goalId: string;
  walletId?: string | null;
  type: "contribution" | "withdrawal";
  amount: number;
  date: number;
  note?: string | null;
};

export async function addGoalEntry(
  input: GoalEntryInput,
  database: GoalDatabase = db,
) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new Error("Amount must be a positive integer in centavos.");
  }

  return database.transaction(async (tx) => {
    const [goal] = await tx
      .select()
      .from(goals)
      .where(eq(goals.id, input.goalId))
      .limit(1);

    if (!goal) {
      throw new Error("Goal not found.");
    }

    if (goal.status === "archived") {
      throw new Error("Archived goals cannot receive new entries.");
    }

    const entries = await tx
      .select({
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, input.goalId));

    const currentBalance = calculateGoalBalance(entries);

    if (
      input.type === "withdrawal" &&
      !canWithdraw(currentBalance, input.amount)
    ) {
      throw new Error("Withdrawal exceeds the available goal balance.");
    }

    const nextBalance =
      input.type === "contribution"
        ? currentBalance + input.amount
        : currentBalance - input.amount;

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new Error("Invalid goal balance.");
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    const now = Date.now();

    await tx.insert(goalContributions).values({
      id: input.id,
      goalId: input.goalId,
      walletId: input.walletId ?? null,
      type: input.type,
      amount: input.amount,
      date: input.date,
      note: input.note ?? null,
      createdAt: now,
      updatedAt: now,
    });

    await tx
      .update(goals)
      .set({
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(goals.id, input.goalId));

    return {
      balance: nextBalance,
      status: nextStatus,
      reachedTarget:
        currentBalance < goal.targetAmount &&
        nextBalance >= goal.targetAmount,
    };
  });
}

export async function editGoalEntry(
  entryId: string,
  updates: Pick<GoalEntryInput, "type" | "amount" | "date" | "note" | "walletId">,
  database: GoalDatabase = db,
) {
  if (!Number.isSafeInteger(updates.amount) || updates.amount <= 0) {
    throw new Error("Amount must be a positive integer in centavos.");
  }

  return database.transaction(async (tx) => {
    const [entry] = await tx
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.id, entryId))
      .limit(1);

    if (!entry) {
      throw new Error("Goal entry not found.");
    }

    const [goal] = await tx
      .select()
      .from(goals)
      .where(eq(goals.id, entry.goalId))
      .limit(1);

    if (!goal) {
      throw new Error("Goal not found.");
    }

    const entries = await tx
      .select({
        id: goalContributions.id,
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, entry.goalId));

    const balanceWithoutEntry = calculateGoalBalance(
      entries.filter((item) => item.id !== entryId),
    );

    if (
      updates.type === "withdrawal" &&
      !canWithdraw(balanceWithoutEntry, updates.amount)
    ) {
      throw new Error("Withdrawal exceeds the available goal balance.");
    }

    const nextBalance =
      updates.type === "contribution"
        ? balanceWithoutEntry + updates.amount
        : balanceWithoutEntry - updates.amount;

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new Error("Invalid goal balance.");
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    const now = Date.now();

    await tx
      .update(goalContributions)
      .set({
        type: updates.type,
        amount: updates.amount,
        date: updates.date,
        note: updates.note ?? null,
        walletId: updates.walletId ?? null,
        updatedAt: now,
      })
      .where(eq(goalContributions.id, entryId));

    await tx
      .update(goals)
      .set({ status: nextStatus, updatedAt: now })
      .where(eq(goals.id, entry.goalId));

    return {
      balance: nextBalance,
      status: nextStatus,
      reachedTarget:
        calculateGoalBalance(entries) < goal.targetAmount &&
        nextBalance >= goal.targetAmount,
    };
  });
}

export async function deleteGoalEntry(
  entryId: string,
  database: GoalDatabase = db,
) {
  return database.transaction(async (tx) => {
    const [entry] = await tx
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.id, entryId))
      .limit(1);

    if (!entry) {
      throw new Error("Goal entry not found.");
    }

    const [goal] = await tx
      .select()
      .from(goals)
      .where(eq(goals.id, entry.goalId))
      .limit(1);

    if (!goal) {
      throw new Error("Goal not found.");
    }

    const entries = await tx
      .select({
        id: goalContributions.id,
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, entry.goalId));

    const remainingEntries = entries.filter(
      (item) => item.id !== entryId,
    );

    const nextBalance = calculateGoalBalance(remainingEntries);

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new Error(
        "Cannot delete this entry because it would make the goal balance negative.",
      );
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    const now = Date.now();

    await tx
      .delete(goalContributions)
      .where(eq(goalContributions.id, entryId));

    await tx
      .update(goals)
      .set({
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(goals.id, entry.goalId));

    return {
      balance: nextBalance,
      status: nextStatus,
      reachedTarget:
        calculateGoalBalance(entries) < goal.targetAmount &&
        nextBalance >= goal.targetAmount,
    };
  });
}
