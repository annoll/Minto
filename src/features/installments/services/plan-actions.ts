/**
 * Putting right and changing what was saved: undoing or correcting a payment,
 * undoing a settlement, editing, cancelling and removing a plan. Each is one
 * database transaction: everything moves together or nothing does.
 */
import { and, asc, eq, gt, inArray, or } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  installmentItems,
  installmentPayments,
  installmentPlans,
  transactions,
  wallets,
} from "../../../db/schema";
import { hasRefunds } from "../../refunds/services/refund-links";
import { scaleInterest } from "../../refunds/services/refund-interest";
import { removeEntry } from "../../transactions/services/transaction-service";
import { insertCardPayment } from "../../wallets/services/transfer-service";
import { getNetAmounts } from "../utils/amounts";
import { InstallmentError, type ScheduleItem } from "../utils/types";
import { allocatePayment } from "./allocate-payment";
import { listWalletItems } from "./item-status";
import { postCharges } from "./post-charges";
import { closePlan, findOpenPlan, type SettlementInput } from "./settlement-service";

type Database = typeof db;
type Tx = Pick<Database, "select" | "insert" | "update" | "delete">;

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Takes a card payment back, and shares later payments out again. */
function undoPayment(tx: Tx, transactionId: string) {
  const payment = tx.select().from(transactions).where(eq(transactions.id, transactionId)).get();

  if (!payment || payment.type !== "transfer" || !payment.destinationWalletId) {
    throw new InstallmentError("This payment no longer exists.");
  }
  const walletId = payment.destinationWalletId;
  const closed = tx
    .select({ id: installmentPlans.id })
    .from(installmentPayments)
    .innerJoin(installmentItems, eq(installmentPayments.itemId, installmentItems.id))
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(eq(installmentPayments.transactionId, transactionId))
    .all();
  const plans = tx.select().from(installmentPlans).where(eq(installmentPlans.walletId, walletId)).all();

  if (plans.some((plan) => plan.settlementTransactionId === transactionId)) {
    throw new InstallmentError("This is a settlement. Undo the settlement instead.");
  }
  if (plans.some((plan) => plan.settledAt !== null && closed.some((row) => row.id === plan.id))) {
    throw new InstallmentError("A settlement counted this payment. Undo that settlement first.");
  }

  // Later payments may now reach further back, so they are shared out again.
  const later = tx
    .select({ payment: transactions })
    .from(transactions)
    .innerJoin(installmentPayments, eq(installmentPayments.transactionId, transactions.id))
    .where(
      and(
        eq(transactions.destinationWalletId, walletId),
        or(
          gt(transactions.date, payment.date),
          and(eq(transactions.date, payment.date), gt(transactions.createdAt, payment.createdAt)),
        ),
      ),
    )
    .orderBy(asc(transactions.date), asc(transactions.createdAt))
    .all()
    .map((row) => row.payment);
  const settlements = new Set(plans.map((plan) => plan.settlementTransactionId));
  const again = [...new Map(later.map((row) => [row.id, row])).values()].filter(
    (row) => !settlements.has(row.id),
  );
  // A settlement's shares are fixed; only ordinary payments move.
  const openItems = new Set(
    listWalletItems(tx, walletId)
      .filter((item) => plans.find((plan) => plan.id === item.planId)!.settledAt === null)
      .map((item) => item.id),
  );

  tx.delete(installmentPayments)
    .where(eq(installmentPayments.transactionId, transactionId))
    .run();
  for (const row of again) {
    // What it gave a closed plan stays; the rest is free to move.
    const shares = tx
      .select()
      .from(installmentPayments)
      .where(eq(installmentPayments.transactionId, row.id))
      .all();
    const moving = shares.filter((share) => openItems.has(share.itemId));
    if (moving.length === 0) continue;

    tx.delete(installmentPayments)
      .where(
        inArray(
          installmentPayments.id,
          moving.map((share) => share.id),
        ),
      )
      .run();
  }
  removeEntry(tx, transactionId);
  for (const row of again) {
    const kept = sum(
      tx
        .select({ amount: installmentPayments.amount })
        .from(installmentPayments)
        .where(eq(installmentPayments.transactionId, row.id))
        .all()
        .map((share) => share.amount),
    );
    allocatePayment(tx, { id: row.id, walletId, amount: row.amount - kept, date: row.date });
  }

  return payment;
}

export async function reversePayment(transactionId: string, database: Database = db) {
  database.transaction((tx) => {
    undoPayment(tx, transactionId);
  });
}

/** A payment recorded wrongly: taken back and recorded again, or not at all. */
export async function correctPayment(
  transactionId: string,
  changes: { id: string; sourceWalletId: string; amount: number; date: number },
  database: Database = db,
) {
  database.transaction((tx) => {
    const payment = undoPayment(tx, transactionId);

    insertCardPayment(tx, {
      ...changes,
      destinationWalletId: payment.destinationWalletId!,
      note: payment.note,
    });
  });
}

/** Takes a settlement's records back and restores the schedule. */
function reopenPlan(tx: Tx, planId: string, now: number) {
  const plan = tx.select().from(installmentPlans).where(eq(installmentPlans.id, planId)).get();

  if (!plan || plan.settledAt === null) {
    throw new InstallmentError("There is no settlement to undo.");
  }

  const items = tx.select().from(installmentItems).where(eq(installmentItems.planId, planId)).all();

  // The fee goes with the settlement, so a refund of it would be left over.
  if (plan.settlementFeeTransactionId && hasRefunds(tx, [plan.settlementFeeTransactionId])) {
    throw new InstallmentError("The settlement fee was refunded. Delete that refund first.");
  }

  if (plan.settlementTransactionId) {
    tx.delete(installmentPayments)
      .where(eq(installmentPayments.transactionId, plan.settlementTransactionId))
      .run();
  }
  tx.update(installmentPlans)
    .set({
      settledAt: null,
      cancelledAt: null,
      settlementAmount: null,
      settlementTransactionId: null,
      settlementFeeTransactionId: null,
      settlementAdjustmentId: null,
      updatedAt: now,
    })
    .where(eq(installmentPlans.id, planId))
    .run();
  // The payment first: it frees the room the other two need on the card.
  for (const id of [
    plan.settlementTransactionId,
    plan.settlementFeeTransactionId,
    plan.settlementAdjustmentId,
  ]) {
    if (id) removeEntry(tx, id);
  }
  for (const item of items) {
    if (item.originalBillingDate === null) continue;
    tx.update(installmentItems)
      .set({
        waivedAmount: 0,
        billingDate: item.originalBillingDate,
        dueDate: item.originalDueDate,
        originalBillingDate: null,
        originalDueDate: null,
        updatedAt: now,
      })
      .where(eq(installmentItems.id, item.id))
      .run();
  }
  // Refunds made while it was closed left the interest as it was.
  scaleInterest(tx, planId, now);
}

/** Opens a settled or cancelled plan again, as it was just before. */
export async function undoSettlement(planId: string, database: Database = db) {
  database.transaction((tx) => {
    const now = Date.now();

    reopenPlan(tx, planId, now);
    postCharges(tx, now);
  });
}

/**
 * Puts right what was typed for a settlement: amount, day or funding wallet.
 * The old records are replaced in one go, so nothing is counted twice. The
 * purchase and earlier payments are not touched.
 */
export async function editSettlement(
  input: SettlementInput & { date: number },
  database: Database = db,
) {
  database.transaction((tx) => {
    const now = Date.now();
    const plan = tx
      .select()
      .from(installmentPlans)
      .where(eq(installmentPlans.id, input.planId))
      .get();

    if (!plan || plan.settledAt === null || plan.cancelledAt !== null) {
      throw new InstallmentError("There is no settlement to edit.");
    }
    reopenPlan(tx, plan.id, now);
    // What was billed after the corrected day was never charged, so stays so.
    closePlan(tx, input, { now, asOf: Math.min(input.date, now) });
    // Other plans' charges that this left for later.
    postCharges(tx, now);
  });
}

/**
 * Calls a plan off. "remove": the provider collects nothing more, so what is
 * owed comes off the card. "keep": what is left becomes ordinary card debt,
 * billed now without the future interest. Recorded spending stays either way.
 */
export async function cancelPlan(
  planId: string,
  mode: "remove" | "keep",
  database: Database = db,
) {
  database.transaction((tx) => {
    const now = Date.now();

    if (mode === "remove") {
      closePlan(
        tx,
        { planId, amount: 0, transferId: "", sourceWalletId: "" },
        { now, cancelled: true },
      );
      return;
    }

    const plan = findOpenPlan(tx, planId, now);
    const today = startOfDay(now);

    for (const item of tx
      .select()
      .from(installmentItems)
      .where(eq(installmentItems.planId, planId))
      .all()) {
      const later = item.billingDate >= today;

      tx.update(installmentItems)
        .set({
          originalBillingDate: item.billingDate,
          originalDueDate: item.dueDate,
          billingDate: later ? today : item.billingDate,
          dueDate: later ? null : item.dueDate,
          waivedAmount: later
            ? item.interestAmount - item.refundedInterest + item.feeAmount
            : item.waivedAmount,
          updatedAt: now,
        })
        .where(eq(installmentItems.id, item.id))
        .run();
    }
    tx.update(installmentPlans)
      .set({ settledAt: now, cancelledAt: now, settlementAmount: 0, updatedAt: now })
      .where(eq(installmentPlans.id, plan.id))
      .run();
  });
}

/**
 * Removes a plan added by mistake, with what Minto recorded for it: interest,
 * fees and an older balance. The purchase and down payment were real spending
 * and stay as ordinary records. Refused once anything was paid or settled.
 */
export async function removePlan(planId: string, database: Database = db) {
  database.transaction((tx) => {
    const plan = tx.select().from(installmentPlans).where(eq(installmentPlans.id, planId)).get();

    if (!plan) throw new InstallmentError("This installment no longer exists.");
    if (plan.settledAt !== null) {
      throw new InstallmentError("A closed installment is kept as history.");
    }

    const items = tx.select().from(installmentItems).where(eq(installmentItems.planId, planId)).all();
    const paid = listWalletItems(tx, plan.walletId).some(
      (item) => item.planId === planId && item.paid > 0,
    );

    if (
      hasRefunds(tx, [
        plan.purchaseTransactionId,
        plan.upfrontFeeTransactionId,
        ...items.map((item) => item.chargeTransactionId),
      ])
    ) {
      throw new InstallmentError("This installment has refunds. Delete them first.");
    }

    if (paid) {
      throw new InstallmentError(
        "This installment has payments. Undo them first, or cancel it instead.",
      );
    }

    for (const item of items) {
      tx.delete(installmentItems).where(eq(installmentItems.id, item.id)).run();
    }
    tx.delete(installmentPlans).where(eq(installmentPlans.id, planId)).run();
    for (const id of [
      ...items.map((item) => item.chargeTransactionId),
      plan.upfrontFeeTransactionId,
      plan.openingAdjustmentId,
    ]) {
      if (id) removeEntry(tx, id);
    }
  });
}

/** A payment still to come, as typed on the edit screen. */
export type FuturePayment = Pick<
  ScheduleItem,
  "billingDate" | "dueDate" | "principalAmount" | "interestAmount" | "feeAmount"
>;

/** Whether nothing was billed or paid on an item yet, so it can still change. */
export function isChangeable(
  item: { billingDate: number; chargeTransactionId: string | null; paid: number },
  now: number,
) {
  return item.billingDate >= startOfDay(now) && item.chargeTransactionId === null && item.paid === 0;
}

/**
 * Renames a plan and replaces the payments still to come. What was billed or
 * paid stays exactly as it was, and so does the total principal.
 */
export async function updatePlan(
  planId: string,
  changes: { name: string; future: readonly FuturePayment[] },
  database: Database = db,
) {
  database.transaction((tx) => {
    const now = Date.now();
    const name = changes.name.trim();
    const plan = tx.select().from(installmentPlans).where(eq(installmentPlans.id, planId)).get();

    if (!plan) throw new InstallmentError("This installment no longer exists.");
    if (!name) throw new InstallmentError("Name this installment.");
    if (plan.settledAt !== null) {
      tx.update(installmentPlans)
        .set({ name, updatedAt: now })
        .where(eq(installmentPlans.id, planId))
        .run();
      return;
    }
    postCharges(tx, now);

    const items = listWalletItems(tx, plan.walletId)
      .filter((item) => item.planId === planId)
      .sort((a, b) => a.number - b.number);
    const old = items.filter((item) => isChangeable(item, now));
    const kept = items.filter((item) => !isChangeable(item, now));
    const future = changes.future;
    const same =
      future.length === old.length &&
      future.every((row, index) =>
        (["billingDate", "dueDate", "principalAmount", "interestAmount", "feeAmount"] as const)
          .every((key) => row[key] === old[index][key]),
      );

    if (same) {
      tx.update(installmentPlans)
        .set({ name, updatedAt: now })
        .where(eq(installmentPlans.id, planId))
        .run();
      return;
    }

    if (hasRefunds(tx, [plan.purchaseTransactionId])) {
      throw new InstallmentError("This installment has a refund. Delete it to change the schedule.");
    }

    if (sum(future.map((row) => row.principalAmount)) !== sum(old.map((row) => row.principalAmount))) {
      throw new InstallmentError("The principal of the coming payments must stay the same in total.");
    }

    let previous = kept.length ? kept[kept.length - 1].billingDate : -Infinity;
    for (const row of future) {
      const amounts = [row.principalAmount, row.interestAmount, row.feeAmount];

      if (!amounts.every((value) => Number.isSafeInteger(value) && value >= 0) || sum(amounts) <= 0) {
        throw new InstallmentError("Enter valid amounts for each payment.");
      }
      if (
        row.billingDate <= previous ||
        row.billingDate < startOfDay(now) ||
        (row.dueDate !== null && row.dueDate < row.billingDate)
      ) {
        throw new InstallmentError("Payments must be in order, and none in the past.");
      }
      previous = row.billingDate;
    }

    for (const item of old) {
      tx.delete(installmentItems).where(eq(installmentItems.id, item.id)).run();
    }
    // Numbers continue after the payments that stay.
    const used = new Set(kept.map((item) => item.number));
    let number = old.length ? old[0].number : (kept[kept.length - 1]?.number ?? 0) + 1;
    for (const row of future) {
      while (used.has(number)) number += 1;
      tx.insert(installmentItems)
        .values({
          id: `${planId}_${number}_${now.toString(36)}`,
          planId,
          number,
          billingDate: row.billingDate,
          dueDate: row.dueDate,
          principalAmount: row.principalAmount,
          interestAmount: row.interestAmount,
          feeAmount: row.feeAmount,
          createdAt: now,
          updatedAt: now,
        })
        .run();
      number += 1;
    }

    const interest = sum([...kept, ...future].map((row) => row.interestAmount));
    tx.update(installmentPlans)
      .set({
        name,
        totalMonths: plan.totalMonths - old.length + future.length,
        scheduleType: "custom",
        interestType: interest > 0 && plan.interestType === "none" ? "fixed" : plan.interestType,
        interestValue: interest > 0 && plan.interestType === "none" ? interest : plan.interestValue,
        processingFee:
          plan.processingFee -
          sum(old.map((item) => getNetAmounts(item).fee)) +
          sum(future.map((row) => row.feeAmount)),
        updatedAt: now,
      })
      .where(eq(installmentPlans.id, planId))
      .run();
  });
}
