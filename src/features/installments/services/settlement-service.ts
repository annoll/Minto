/**
 * Early settlement, for the amount the provider really asks. One database
 * transaction records the extra charge or the discount, the payment from the
 * funding wallet and its allocations. Earlier payments stay as they are.
 */
import { and, eq } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  installmentItems,
  installmentPlans,
  transactions,
  wallets,
} from "../../../db/schema";
import { insertTransfer } from "../../wallets/services/transfer-service";
import { calculateSettlement, getNetAmounts } from "../utils/amounts";
import { InstallmentError } from "../utils/types";
import { insertAllocation } from "./allocate-payment";
import { ensureFeesCategory } from "./fees-category";
import { listWalletItems } from "./item-status";
import { postCharges } from "./post-charges";

export type SettlementInput = {
  planId: string;
  /** Integer centavos, as paid. Zero when the provider forgives the rest. */
  amount: number;
  /** The id of the payment to record. */
  transferId: string;
  sourceWalletId: string;
};

type Tx = Pick<typeof db, "select" | "insert" | "update" | "delete">;

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** An open plan on a card that can still be changed, with its charges posted. */
export function findOpenPlan(tx: Tx, planId: string, now: number, asOf: number = now) {
  const plan = tx.select().from(installmentPlans).where(eq(installmentPlans.id, planId)).get();

  if (!plan) throw new InstallmentError("This installment no longer exists.");
  if (plan.settledAt !== null) {
    throw new InstallmentError(
      plan.cancelledAt !== null
        ? "This installment was cancelled."
        : "This installment is already settled.",
    );
  }
  postCharges(tx, now, asOf);

  const card = tx.select().from(wallets).where(eq(wallets.id, plan.walletId)).get()!;
  if (card.isArchived) throw new InstallmentError(`${card.name} is archived.`);

  return plan;
}

/**
 * Closes a plan for the amount paid, inside the caller's transaction.
 * `cancelled` marks it as called off instead of paid off.
 */
export function closePlan(
  tx: Tx,
  input: SettlementInput & { date?: number },
  {
    now,
    cancelled = false,
    asOf = now,
  }: {
    now: number;
    cancelled?: boolean;
    /** Billed charges from this day on are not posted before closing. */
    asOf?: number;
  },
) {
  const { planId, amount, transferId, sourceWalletId } = input;
  const date = input.date ?? now;
  const plan = findOpenPlan(tx, planId, now, asOf);
  const findCard = () => tx.select().from(wallets).where(eq(wallets.id, plan.walletId)).get()!;

  if (date > now && startOfDay(date) > startOfDay(now)) {
    throw new InstallmentError("A settlement can't be dated in the future.");
  }

  const items = listWalletItems(tx, plan.walletId).filter((item) => item.planId === planId);
  const paid = Object.fromEntries(items.map((item) => [item.number, item.paid]));
  // Its interest is already on the card, so the settlement can't predate it.
  if (
    items.some(
      (item) => item.billingDate >= startOfDay(date) && item.chargeTransactionId !== null,
    )
  ) {
    throw new InstallmentError("Interest was added after that date. Pick a later date.");
  }
  const result = calculateSettlement(items, amount, new Date(date), paid);
  const day = startOfDay(date);
  const moveBalance = (by: number) => {
    const balance = findCard().balance + by;
    if (!Number.isSafeInteger(balance)) throw new InstallmentError("Amount is too large.");
    tx.update(wallets).set({ balance, updatedAt: now }).where(eq(wallets.id, plan.walletId)).run();
  };

  // Forgiven debt is taken off, not recorded as money coming in.
  let adjustmentId: string | null = null;
  if (result.discount > 0) {
    if (findCard().balance + result.discount > 0) {
      throw new InstallmentError("The card owes less than this settlement forgives.");
    }
    adjustmentId = `${planId}_discount`;
    tx.insert(transactions)
      .values({
        id: adjustmentId,
        type: "adjustment",
        amount: result.discount,
        walletId: plan.walletId,
        note: `${cancelled ? "Cancelled installment" : "Settlement discount"} · ${plan.name}`,
        date,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    moveBalance(result.discount);
  }

  let feeId: string | null = null;
  if (result.extraCharge > 0) {
    feeId = `${planId}_settlement_fee`;
    tx.insert(transactions)
      .values({
        id: feeId,
        type: "expense",
        amount: result.extraCharge,
        walletId: plan.walletId,
        categoryId: ensureFeesCategory(tx),
        note: `Settlement fee · ${plan.name}`,
        date,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    moveBalance(-result.extraCharge);
  }

  if (amount > 0) {
    insertTransfer(
      tx,
      {
        id: transferId,
        sourceWalletId,
        destinationWalletId: plan.walletId,
        amount,
        note: `Early settlement · ${plan.name}`,
        date,
      },
      (source) => {
        if (source.type === "credit") {
          throw new InstallmentError("A card can't be paid from a credit wallet.");
        }
      },
    );
  }

  for (const settled of result.items) {
    const item = items.find((row) => row.number === settled.number)!;
    const net = getNetAmounts(settled);
    const share = net.principal + net.interest + net.fee - item.paid;

    if (share > 0) insertAllocation(tx, item.id, transferId, share);

    // What wasn't billed yet is billed now, so no later statement asks for it.
    const later = item.billingDate >= day;
    tx.update(installmentItems)
      .set({
        waivedAmount: settled.waivedAmount,
        originalBillingDate: item.billingDate,
        originalDueDate: item.dueDate,
        billingDate: later ? day : item.billingDate,
        dueDate: later ? day : item.dueDate,
        updatedAt: now,
      })
      .where(and(eq(installmentItems.id, item.id), eq(installmentItems.planId, planId)))
      .run();
  }

  tx.update(installmentPlans)
    .set({
      settledAt: date,
      cancelledAt: cancelled ? date : null,
      settlementAmount: amount,
      settlementTransactionId: amount > 0 ? transferId : null,
      settlementFeeTransactionId: feeId,
      settlementAdjustmentId: adjustmentId,
      updatedAt: now,
    })
    .where(eq(installmentPlans.id, planId))
    .run();

  return { discount: result.discount, extraCharge: result.extraCharge };
}

export async function settlePlan(
  input: SettlementInput & { date?: number },
  database: typeof db = db,
) {
  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  return database.transaction((tx) => closePlan(tx, input, { now: Date.now() }));
}
