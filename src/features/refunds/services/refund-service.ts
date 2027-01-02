/**
 * Recording, changing and removing refunds. Each is one database transaction.
 *
 * A refund first lowers what is still owed for the purchase (an installment
 * plan, or a PayLater wallet) and gives the rest to the chosen wallet. Both are
 * adjustment transactions, so nothing counts as income.
 */
import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  installmentItems,
  installmentPlans,
  refundItems,
  refunds,
  transactions,
  wallets,
} from "../../../db/schema";
import { listWalletItems } from "../../installments/services/item-status";
import { postCharges } from "../../installments/services/post-charges";
import { getScheduleTotals } from "../../installments/utils/amounts";
import { splitByWeight } from "../utils/refund-math";
import { scaleInterest } from "./refund-interest";
import { findRefundLink } from "./refund-links";

type Database = typeof db;
type Tx = Pick<Database, "select" | "insert" | "update" | "delete">;

/** A rule the refund breaks. Its message is safe to show to the user. */
export class RefundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RefundError";
  }
}

export type RefundInput = {
  /** The caller's, so saving twice is refused. */
  id: string;
  purchaseId: string;
  /** Integer centavos. */
  amount: number;
  destinationWalletId: string;
  /** Milliseconds. */
  date: number;
  note?: string | null;
};

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
const money = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const findWallet = (tx: Tx, id: string) => {
  const wallet = tx.select().from(wallets).where(eq(wallets.id, id)).get();

  if (!wallet) throw new RefundError("Wallet not found.");

  return wallet;
};

/** Moves a balance. Whether the result is allowed is checked at the end. */
function move(tx: Tx, walletId: string, by: number, before: Map<string, number>, now: number) {
  const wallet = findWallet(tx, walletId);

  if (wallet.isArchived) throw new RefundError(`${wallet.name} is archived. Restore it first.`);
  const balance = wallet.balance + by;
  if (!Number.isSafeInteger(balance)) throw new RefundError("Amount is too large.");
  if (!before.has(walletId)) before.set(walletId, wallet.balance);

  tx.update(wallets).set({ balance, updatedAt: now }).where(eq(wallets.id, walletId)).run();
}

/** No wallet may end up worse off than the rules allow. */
function checkBalances(tx: Tx, before: Map<string, number>) {
  for (const [walletId, old] of before) {
    const wallet = findWallet(tx, walletId);

    if (wallet.type !== "credit" && wallet.balance < Math.min(old, 0)) {
      throw new RefundError(`${wallet.name} doesn't have enough balance for this change.`);
    }
    if (wallet.type === "credit" && wallet.balance > Math.max(old, 0)) {
      throw new RefundError(`${wallet.name} would be overpaid. Choose another wallet.`);
    }
  }
}

/** Installment principal the wallet's plans still have to collect. */
function planDebt(tx: Tx, walletId: string, today: number) {
  return sum(
    listWalletItems(tx, walletId).map(
      (item) => getScheduleTotals([item], new Date(today), { [item.number]: item.paid }).principal,
    ),
  );
}

const findPlan = (tx: Tx, purchaseId: string) =>
  tx.select().from(installmentPlans).where(eq(installmentPlans.purchaseTransactionId, purchaseId)).get();

function apply(tx: Tx, input: RefundInput, before: Map<string, number>, now: number) {
  const { id, purchaseId, amount, destinationWalletId, date } = input;
  const today = startOfDay(now);

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RefundError("Enter an amount above zero.");
  }
  if (tx.select().from(refunds).where(eq(refunds.id, id)).get()) {
    throw new RefundError("This refund was already saved.");
  }

  const purchase = tx.select().from(transactions).where(eq(transactions.id, purchaseId)).get();
  if (!purchase || purchase.type !== "expense" || findRefundLink(tx, purchaseId) === "refund") {
    throw new RefundError("Only an expense or purchase can be refunded.");
  }
  if (startOfDay(date) > today) throw new RefundError("A refund can't be dated in the future.");
  if (startOfDay(date) < startOfDay(purchase.date)) {
    throw new RefundError("A refund can't be dated before the purchase.");
  }

  const refunded = sum(
    tx.select().from(refunds).where(eq(refunds.purchaseTransactionId, purchaseId)).all()
      .map((row) => row.amount),
  );
  const refundable = purchase.amount - refunded;
  if (amount > refundable) {
    throw new RefundError(`Only ${money(refundable)} is left to refund.`);
  }

  // So that what is billed is settled before it counts as owed or not.
  postCharges(tx, now);

  const source = findWallet(tx, purchase.walletId);
  const destination = findWallet(tx, destinationWalletId);
  if (destination.isArchived) throw new RefundError(`${destination.name} is archived.`);
  if (destination.currency !== source.currency) {
    throw new RefundError(`Choose a ${source.currency} wallet.`);
  }
  if (destination.type === "credit" && destination.id !== source.id) {
    throw new RefundError("A refund can only go back to the card it was bought with.");
  }

  const plan = findPlan(tx, purchaseId);
  const debt = Math.max(-source.balance, 0);
  const items = plan
    ? listWalletItems(tx, source.id)
        .filter((item) => item.planId === plan.id)
        .sort((a, b) => a.number - b.number)
        .map((item) => ({
          ...item,
          open: getScheduleTotals([item], new Date(today), { [item.number]: item.paid }).principal,
        }))
    : [];

  // What goes against the obligation before any money is handed back.
  const toDebt = plan
    ? Math.min(amount, sum(items.map((item) => item.open)), debt)
    : source.type === "credit" && source.creditSubtype === "bnpl"
      ? Math.min(amount, Math.max(debt - planDebt(tx, source.id, today), 0))
      : 0;
  const toWallet = amount - toDebt;
  const purchaseName = purchase.note ? ` · ${purchase.note}` : "";
  const insert = (entryId: string, walletId: string, value: number) => {
    move(tx, walletId, value, before, now);
    tx.insert(transactions)
      .values({
        id: entryId,
        type: "adjustment",
        amount: value,
        walletId,
        note: `Refund${purchaseName}`,
        date,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    return entryId;
  };

  const debtTransactionId = toDebt > 0 ? insert(`${id}_debt`, source.id, toDebt) : null;
  tx.insert(refunds)
    .values({
      id,
      purchaseTransactionId: purchaseId,
      amount,
      destinationWalletId,
      date,
      note: input.note?.trim() || null,
      debtTransactionId,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  if (plan && toDebt > 0) {
    // The payments to come share it; billed ones only once those are used up.
    const later = items.filter((item) => item.billingDate >= today);
    const billed = items.filter((item) => item.billingDate < today).reverse();
    let left = toDebt;
    const take = splitByWeight(
      Math.min(left, sum(later.map((item) => item.open))),
      later.map((item) => item.open),
    ).map((share, index) => ({ item: later[index], share }));
    left -= sum(take.map((row) => row.share));
    for (const item of billed) {
      const share = Math.min(left, item.open);
      take.push({ item, share });
      left -= share;
    }

    for (const { item, share } of take) {
      if (share <= 0) continue;
      tx.insert(refundItems)
        .values({
          id: `${id}_${item.id}`,
          refundId: id,
          itemId: item.id,
          principalAmount: share,
          createdAt: now,
          updatedAt: now,
        })
        .run();
      tx.update(installmentItems)
        .set({ refundedPrincipal: item.refundedPrincipal + share, updatedAt: now })
        .where(eq(installmentItems.id, item.id))
        .run();
    }
    // A closed plan has already waived what it will not bill.
    if (plan.settledAt === null) scaleInterest(tx, plan.id, now);
  }

  if (toWallet > 0) {
    // A card can be given back only what it owes outside installments.
    if (destination.type === "credit") {
      const room = Math.max(
        -findWallet(tx, destination.id).balance - planDebt(tx, destination.id, today),
        0,
      );
      if (toWallet > room) {
        throw new RefundError(
          `${destination.name} owes ${money(room)} outside installments. Choose another wallet.`,
        );
      }
    }
    const walletTransactionId = insert(`${id}_wallet`, destination.id, toWallet);
    tx.update(refunds).set({ walletTransactionId }).where(eq(refunds.id, id)).run();
  }

  const planLeft = plan ? sum(items.map((item) => item.open)) - toDebt : null;

  return { toDebt, toWallet, refundable, remaining: refundable - amount, planLeft };
}

/** Takes a refund back out, as if it had not been recorded. */
function revert(tx: Tx, refundId: string, before: Map<string, number>, now: number) {
  const refund = tx.select().from(refunds).where(eq(refunds.id, refundId)).get();

  if (!refund) throw new RefundError("This refund no longer exists.");

  const taken = tx.select().from(refundItems).where(eq(refundItems.refundId, refundId)).all();
  const plan = findPlan(tx, refund.purchaseTransactionId);

  if (taken.length && plan && plan.settledAt !== null) {
    throw new RefundError(
      plan.cancelledAt !== null
        ? "Undo the installment's cancellation first."
        : "Undo the installment's settlement first.",
    );
  }

  for (const row of taken) {
    const item = tx.select().from(installmentItems).where(eq(installmentItems.id, row.itemId)).get()!;
    tx.delete(refundItems).where(eq(refundItems.id, row.id)).run();
    tx.update(installmentItems)
      .set({ refundedPrincipal: item.refundedPrincipal - row.principalAmount, updatedAt: now })
      .where(eq(installmentItems.id, item.id))
      .run();
  }
  if (taken.length && plan) scaleInterest(tx, plan.id, now);

  tx.delete(refunds).where(eq(refunds.id, refundId)).run();
  for (const id of [refund.debtTransactionId, refund.walletTransactionId]) {
    if (!id) continue;
    const entry = tx.select().from(transactions).where(eq(transactions.id, id)).get()!;
    move(tx, entry.walletId, -entry.amount, before, now);
    tx.delete(transactions).where(eq(transactions.id, id)).run();
  }

  return refund;
}

export type RefundEffect = ReturnType<typeof apply>;

export async function createRefund(input: RefundInput, database: Database = db) {
  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  return database.transaction((tx) => {
    const before = new Map<string, number>();
    const effect = apply(tx, input, before, Date.now());
    checkBalances(tx, before);

    return effect;
  });
}

/** Replaces a refund with what was typed, moving each wallet by the difference. */
export async function updateRefund(input: RefundInput, database: Database = db) {
  return database.transaction((tx) => {
    const now = Date.now();
    const before = new Map<string, number>();
    const old = tx.select().from(refunds).where(eq(refunds.id, input.id)).get();

    if (!old) throw new RefundError("This refund no longer exists.");

    // A note alone mustn't touch the money or the schedule.
    if (
      old.amount === input.amount &&
      old.destinationWalletId === input.destinationWalletId &&
      startOfDay(old.date) === startOfDay(input.date)
    ) {
      tx.update(refunds)
        .set({ note: input.note?.trim() || null, updatedAt: now })
        .where(eq(refunds.id, input.id))
        .run();
      return;
    }

    revert(tx, input.id, before, now);
    apply(tx, { ...input, purchaseId: old.purchaseTransactionId }, before, now);
    checkBalances(tx, before);
    tx.update(refunds).set({ createdAt: old.createdAt }).where(eq(refunds.id, input.id)).run();
  });
}

export async function deleteRefund(id: string, database: Database = db) {
  database.transaction((tx) => {
    const before = new Map<string, number>();
    revert(tx, id, before, Date.now());
    checkBalances(tx, before);
  });
}

const ROLLBACK = Symbol("preview");

/**
 * What saving would do, worked out by doing it and rolling it back. With
 * `replacing`, the refund of that id is being edited.
 */
export function previewRefund(
  input: RefundInput,
  { replacing = false }: { replacing?: boolean } = {},
  database: Database = db,
) {
  let effect: RefundEffect | undefined;

  try {
    database.transaction((tx) => {
      const now = Date.now();
      const before = new Map<string, number>();
      if (replacing) revert(tx, input.id, before, now);
      effect = apply(tx, input, before, now);
      checkBalances(tx, before);
      throw ROLLBACK;
    });
  } catch (reason) {
    if (reason !== ROLLBACK) throw reason;
  }

  return effect!;
}
