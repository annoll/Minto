import { db } from "../../../db/client";
import { listGoalMoves } from "../../goals/services/goal-moves";
import { listTransactions } from "./transaction-service";

/**
 * Everything that moved money in a wallet, newest first: transactions and goal
 * moves. Takes the same options as `listTransactions`.
 */
export async function listActivity(
  options: { limit?: number; walletId?: string; since?: number } = {},
  database: typeof db = db,
) {
  const [transactions, goalMoves] = await Promise.all([
    listTransactions(options, database),
    listGoalMoves(options, database),
  ]);
  // Sorting keeps each list's own order among equal dates.
  const entries = [...transactions, ...goalMoves].sort((a, b) => b.date - a.date);

  return options.limit ? entries.slice(0, options.limit) : entries;
}
