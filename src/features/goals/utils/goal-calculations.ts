export type GoalStatus = "active" | "completed" | "archived";

export type GoalEntry = {
  type: "contribution" | "withdrawal";
  amount: number;
};

export function calculateGoalBalance(entries: GoalEntry[]): number {
  return entries.reduce((balance, entry) => {
    return entry.type === "contribution"
      ? balance + entry.amount
      : balance - entry.amount;
  }, 0);
}

export function calculateGoalStatus(
  currentBalance: number,
  targetAmount: number,
  currentStatus: GoalStatus,
): GoalStatus {
  if (currentStatus === "archived") {
    return "archived";
  }

  return currentBalance >= targetAmount ? "completed" : "active";
}

export function canWithdraw(
  currentBalance: number,
  withdrawalAmount: number,
): boolean {
  return (
    Number.isSafeInteger(currentBalance) &&
    Number.isSafeInteger(withdrawalAmount) &&
    currentBalance >= 0 &&
    withdrawalAmount > 0 &&
    withdrawalAmount <= currentBalance
  );
}

/**
 * All goals together. `progress`, from 0 to 1, doesn't let what one goal has
 * past its target make up for another.
 */
export function getGoalTotals(
  goals: readonly { saved: number; targetAmount: number }[],
) {
  let saved = 0;
  let target = 0;
  let counted = 0;

  for (const goal of goals) {
    saved += goal.saved;
    target += goal.targetAmount;
    counted += Math.min(goal.saved, goal.targetAmount);
  }

  return { saved, target, progress: target > 0 ? counted / target : 0 };
}

/**
 * The goals to show first: those closest to their target that haven't reached
 * it, then reached ones if there is room.
 */
export function getTopGoals<T extends { saved: number; targetAmount: number }>(
  goals: readonly T[],
  count: number,
) {
  const rank = (goal: T) => {
    const ratio = goal.saved / goal.targetAmount;
    return ratio >= 1 ? -1 : ratio;
  };

  return [...goals].sort((a, b) => rank(b) - rank(a)).slice(0, count);
}
