import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "../../../db/client";
import { goalContributions, goals, wallets } from "../../../db/schema";
import type { TransactionEntry } from "../../transactions/types";
import { walletDelta } from "./goal-wallet";

type GoalDatabase = typeof db;

/**
 * Money that goals took from or gave back to wallets, shaped like the rows of a
 * transaction list, newest first. Entries of unlinked goals moved no money, so
 * they are left out. The amount is signed from the wallet's side.
 */
export async function listGoalMoves(
  { limit, walletId, since }: { limit?: number; walletId?: string; since?: number } = {},
  database: GoalDatabase = db,
): Promise<TransactionEntry[]> {
  const query = database
    .select({
      id: goalContributions.id,
      type: goalContributions.type,
      amount: goalContributions.amount,
      date: goalContributions.date,
      walletId: wallets.id,
      walletName: wallets.name,
      goalId: goals.id,
      goalName: goals.name,
      icon: goals.icon,
      color: goals.color,
    })
    .from(goalContributions)
    .innerJoin(goals, eq(goalContributions.goalId, goals.id))
    .innerJoin(wallets, eq(goalContributions.walletId, wallets.id))
    .where(
      and(
        walletId ? eq(goalContributions.walletId, walletId) : undefined,
        since === undefined ? undefined : gte(goalContributions.date, since),
      ),
    )
    .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt));
  const rows = await (limit ? query.limit(limit) : query);

  return rows.map(({ type, amount, icon, color, ...row }) => ({
    ...row,
    type: "goal" as const,
    amount: walletDelta({ type, amount }),
    note: null,
    destinationWalletId: null,
    destinationName: null,
    destinationType: null,
    categoryName: null,
    categoryIcon: icon,
    categoryColor: color,
  }));
}
