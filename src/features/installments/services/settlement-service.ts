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

export async function settlePlan(input: SettlementInput, database: typeof db = db) {
  const { planId, amount, transferId, sourceWalletId } = input;

  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  return database.transaction((tx) => {
    const now = Date.now();
    const plan = tx.select().from(installmentPlans).where(eq(installmentPlans.id, planId)).get();

    if (!plan) throw new InstallmentError("This installment no longer exists.");
    if (plan.settledAt !== null) {
      throw new InstallmentError("This installment is already settled.");
    }
    postCharges(tx, now);

    const findCard = () => tx.select().from(wallets).where(eq(wallets.id, plan.walletId)).get()!;
    if (findCard().isArchived) throw new InstallmentError(`${findCard().name} is archived.`);

    const items = listWalletItems(tx, plan.walletId).filter((item) => item.planId === planId);
    const paid = Object.fromEntries(items.map((item) => [item.number, item.paid]));
    const result = calculateSettlement(items, amount, new Date(now), paid);
    const today = new Date(now).setHours(0, 0, 0, 0);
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
          note: `Settlement discount · ${plan.name}`,
          date: now,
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
          date: now,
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
          date: now,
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
      const later = item.billingDate >= today;
      tx.update(installmentItems)
        .set({
          waivedAmount: settled.waivedAmount,
          billingDate: later ? today : item.billingDate,
          dueDate: later ? today : item.dueDate,
          updatedAt: now,
        })
        .where(and(eq(installmentItems.id, item.id), eq(installmentItems.planId, planId)))
        .run();
    }

    tx.update(installmentPlans)
      .set({
        settledAt: now,
        settlementAmount: amount,
        settlementTransactionId: amount > 0 ? transferId : null,
        settlementFeeTransactionId: feeId,
        settlementAdjustmentId: adjustmentId,
        updatedAt: now,
      })
      .where(eq(installmentPlans.id, planId))
      .run();

    return { discount: result.discount, extraCharge: result.extraCharge };
  });
}
