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
