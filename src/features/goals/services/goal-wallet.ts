import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { wallets } from "../../../db/schema";
import { GoalRuleError } from "../utils/goal-rule-error";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Money an entry takes from (negative) or gives to (positive) its wallet. */
export function walletDelta(entry: {
  type: "contribution" | "withdrawal";
  amount: number;
}) {
  return entry.type === "contribution" ? -entry.amount : entry.amount;
}

/** Throws unless the wallet exists and can hold goal money. */
export function getGoalWallet(tx: Transaction, walletId: string) {
  const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

  if (!wallet) throw new GoalRuleError("The linked wallet no longer exists.");
  if (wallet.isArchived) {
    throw new GoalRuleError(`${wallet.name} is archived. Restore it first.`);
  }
  if (wallet.type === "credit") {
    throw new GoalRuleError("A credit wallet can't be linked to a goal.");
  }

  return wallet;
}

/** Moves a wallet's balance by `delta`. It can't go below zero. */
export function moveWalletBalance(
  tx: Transaction,
  walletId: string,
  delta: number,
  now: number,
) {
  if (delta === 0) return;

  const wallet = getGoalWallet(tx, walletId);
  const balance = wallet.balance + delta;

  if (!Number.isSafeInteger(balance) || balance < 0) {
    throw new GoalRuleError(`Not enough money in ${wallet.name}.`);
  }

  tx.update(wallets)
    .set({ balance, updatedAt: now })
    .where(eq(wallets.id, walletId))
    .run();
}
