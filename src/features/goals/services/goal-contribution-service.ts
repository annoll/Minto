import { eq } from "drizzle-orm";
import { db } from "../../../db/client";

 type GoalDatabase = typeof db;
import { goals, goalContributions } from "../../../db/schema";
import {
  calculateGoalBalance,
  calculateGoalStatus,
  canWithdraw,
} from "../utils/goal-calculations";
import { GoalRuleError } from "../utils/goal-rule-error";
import { moveWalletBalance, walletDelta } from "./goal-wallet";

// Transaction callbacks here are synchronous on purpose: the Expo SQLite driver
// commits as soon as the callback returns, so queries after an `await` would
// run outside the transaction and couldn't roll back.

export type GoalEntryInput = {
  id: string;
  goalId: string;
  walletId?: string | null;
  type: "contribution" | "withdrawal";
  amount: number;
  date: number;
  note?: string | null;
};

/** Otherwise what is saved could go back to a wallet it never came from. */
function assertSameLink(entryWalletId?: string | null, goalWalletId?: string | null) {
  if ((entryWalletId ?? null) !== (goalWalletId ?? null)) {
    throw new GoalRuleError(
      "This entry was made before the wallet link changed, so it stays.",
    );
  }
}

export async function addGoalEntry(
  input: GoalEntryInput,
  database: GoalDatabase = db,
) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new GoalRuleError("Amount must be a positive integer in centavos.");
  }

  return database.transaction((tx) => {
    const goal = tx
      .select()
      .from(goals)
      .where(eq(goals.id, input.goalId))
      .get();

    if (!goal) {
      throw new GoalRuleError("Goal not found.");
    }

    if (goal.status === "archived") {
      throw new GoalRuleError("Archived goals cannot receive new entries.");
    }

    const entries = tx
      .select({
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, input.goalId))
      .all();

    const currentBalance = calculateGoalBalance(entries);

    if (
      input.type === "withdrawal" &&
      !canWithdraw(currentBalance, input.amount)
    ) {
      throw new GoalRuleError("Withdrawal exceeds the available goal balance.");
    }

    const nextBalance =
      input.type === "contribution"
        ? currentBalance + input.amount
        : currentBalance - input.amount;

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new GoalRuleError("Invalid goal balance.");
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    // Money must move through the wallet the goal is really linked to.
    if ((input.walletId ?? null) !== (goal.walletId ?? null)) {
      throw new GoalRuleError("The wallet link changed. Reopen the goal and try again.");
    }

    const now = Date.now();

    if (input.walletId) {
      moveWalletBalance(tx, input.walletId, walletDelta(input), now);
    }

    tx.insert(goalContributions).values({
      id: input.id,
      goalId: input.goalId,
      walletId: input.walletId ?? null,
      type: input.type,
      amount: input.amount,
      date: input.date,
      note: input.note ?? null,
      createdAt: now,
      updatedAt: now,
    }).run();

    tx.update(goals)
      .set({
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(goals.id, input.goalId))
      .run();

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
    throw new GoalRuleError("Amount must be a positive integer in centavos.");
  }

  return database.transaction((tx) => {
    const entry = tx
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.id, entryId))
      .get();

    if (!entry) {
      throw new GoalRuleError("Goal entry not found.");
    }

    const goal = tx
      .select()
      .from(goals)
      .where(eq(goals.id, entry.goalId))
      .get();

    if (!goal) {
      throw new GoalRuleError("Goal not found.");
    }

    assertSameLink(entry.walletId, goal.walletId);
    assertSameLink(updates.walletId, goal.walletId);

    const entries = tx
      .select({
        id: goalContributions.id,
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, entry.goalId))
      .all();

    const balanceWithoutEntry = calculateGoalBalance(
      entries.filter((item) => item.id !== entryId),
    );

    if (
      updates.type === "withdrawal" &&
      !canWithdraw(balanceWithoutEntry, updates.amount)
    ) {
      throw new GoalRuleError("Withdrawal exceeds the available goal balance.");
    }

    const nextBalance =
      updates.type === "contribution"
        ? balanceWithoutEntry + updates.amount
        : balanceWithoutEntry - updates.amount;

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new GoalRuleError("Invalid goal balance.");
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    const now = Date.now();
    const changes = new Map<string, number>();

    if (entry.walletId) changes.set(entry.walletId, -walletDelta(entry));
    if (updates.walletId) {
      changes.set(
        updates.walletId,
        (changes.get(updates.walletId) ?? 0) + walletDelta(updates),
      );
    }
    for (const [walletId, delta] of changes) {
      moveWalletBalance(tx, walletId, delta, now);
    }

    tx.update(goalContributions)
      .set({
        type: updates.type,
        amount: updates.amount,
        date: updates.date,
        note: updates.note ?? null,
        walletId: updates.walletId ?? null,
        updatedAt: now,
      })
      .where(eq(goalContributions.id, entryId))
      .run();

    tx.update(goals)
      .set({ status: nextStatus, updatedAt: now })
      .where(eq(goals.id, entry.goalId))
      .run();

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
  return database.transaction((tx) => {
    const entry = tx
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.id, entryId))
      .get();

    if (!entry) {
      throw new GoalRuleError("Goal entry not found.");
    }

    const goal = tx
      .select()
      .from(goals)
      .where(eq(goals.id, entry.goalId))
      .get();

    if (!goal) {
      throw new GoalRuleError("Goal not found.");
    }

    assertSameLink(entry.walletId, goal.walletId);

    const entries = tx
      .select({
        id: goalContributions.id,
        type: goalContributions.type,
        amount: goalContributions.amount,
      })
      .from(goalContributions)
      .where(eq(goalContributions.goalId, entry.goalId))
      .all();

    const remainingEntries = entries.filter(
      (item) => item.id !== entryId,
    );

    const nextBalance = calculateGoalBalance(remainingEntries);

    if (!Number.isSafeInteger(nextBalance) || nextBalance < 0) {
      throw new GoalRuleError(
        "Cannot delete this entry because it would make the goal balance negative.",
      );
    }

    const nextStatus = calculateGoalStatus(
      nextBalance,
      goal.targetAmount,
      goal.status,
    );

    const now = Date.now();

    if (entry.walletId) {
      moveWalletBalance(tx, entry.walletId, -walletDelta(entry), now);
    }

    tx.delete(goalContributions)
      .where(eq(goalContributions.id, entryId))
      .run();

    tx.update(goals)
      .set({
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(goals.id, entry.goalId))
      .run();

    return {
      balance: nextBalance,
      status: nextStatus,
      reachedTarget:
        calculateGoalBalance(entries) < goal.targetAmount &&
        nextBalance >= goal.targetAmount,
    };
  });
}
