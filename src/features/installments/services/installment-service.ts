/**
 * Saves installment plans. Every write of one plan happens in one database
 * transaction, whose callback is synchronous (see `transfer-service.ts`).
 *
 * Ids are the caller's: saving the same plan id twice is refused, so a repeated
 * tap can't record a second expense or adjustment.
 */
import { asc, eq } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  installmentItems,
  installmentPayments,
  installmentPlans,
  transactions,
  wallets,
} from "../../../db/schema";
import { hasRefunds } from "../../refunds/services/refund-links";
import { insertEntry } from "../../transactions/services/transaction-service";
import { getNetAmounts, getScheduleTotals, type Paid } from "../utils/amounts";
import { InstallmentError, type Interest, type ScheduleItem } from "../utils/types";
import { ensureFeesCategory } from "./fees-category";
import { findInstallmentLink } from "./installment-links";

type Database = typeof db;
type Reader = Pick<Database, "select">;

type PlanInput = {
  id: string;
  walletId: string;
  name: string;
  interest: Interest;
  scheduleType: "equal" | "custom";
  billingMode: "statement" | "own_dates";
  /** From `buildEqualSchedule` or `buildCustomSchedule`. */
  items: readonly ScheduleItem[];
};

export type NewPlanInput = PlanInput & {
  /** An expense already recorded on the wallet, or one to record now. */
  purchase:
    | { transactionId: string }
    | {
        id: string;
        /** Integer centavos. */
        amount: number;
        categoryId: string;
        subcategoryId?: string | null;
        note?: string | null;
        /** Milliseconds. */
        date: number;
      };
  /** A processing fee charged at once, outside the schedule. */
  upfrontFee?: number;
  /** Paid at once from another wallet. The purchase above is what was financed. */
  downPayment?: { walletId: string; amount: number };
};

export type ExistingPlanInput = PlanInput & {
  totalMonths: number;
  /** Whether the card's Used Credit already has what is left of this debt. */
  includedInUsedCredit: boolean;
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function startOfDay(time: number) {
  return new Date(time).setHours(0, 0, 0, 0);
}

function checkItems(items: readonly ScheduleItem[], interest: Interest) {
  if (items.length === 0) throw new InstallmentError("Add at least one payment.");

  items.forEach((item, index) => {
    const amounts = [item.principalAmount, item.interestAmount, item.feeAmount];

    if (!amounts.every((value) => Number.isSafeInteger(value) && value >= 0)) {
      throw new InstallmentError("Enter valid amounts for each payment.");
    }
    if (sum(amounts) <= 0) throw new InstallmentError("A payment can't be empty.");
    if (item.waivedAmount !== 0) {
      throw new InstallmentError("A new plan has nothing waived.");
    }
    if (!Number.isSafeInteger(item.number) || item.number !== items[0].number + index) {
      throw new InstallmentError("Payments must be numbered one after another.");
    }
    if (
      !Number.isSafeInteger(item.billingDate) ||
      (item.dueDate !== null && !(item.dueDate >= item.billingDate)) ||
      (index > 0 && item.billingDate <= items[index - 1].billingDate)
    ) {
      throw new InstallmentError("Check the dates of the payments.");
    }
    if (interest.type === "none" && item.interestAmount > 0) {
      throw new InstallmentError("This plan has no interest.");
    }
  });
  if (items[0].number < 1) {
    throw new InstallmentError("Payments must be numbered one after another.");
  }
}

/** The wallet, once the plan may be added to it. */
function checkPlan(tx: Reader, input: PlanInput) {
  const name = input.name.trim();

  if (!name) throw new InstallmentError("Name this installment.");
  if (tx.select().from(installmentPlans).where(eq(installmentPlans.id, input.id)).get()) {
    throw new InstallmentError("This installment was already saved.");
  }

  const wallet = tx.select().from(wallets).where(eq(wallets.id, input.walletId)).get();

  if (!wallet) throw new InstallmentError("Wallet not found.");
  if (wallet.type !== "credit") {
    throw new InstallmentError("Installments need a Credit Card or PayLater wallet.");
  }
  if (wallet.isArchived) throw new InstallmentError(`${wallet.name} is archived.`);
  if (input.billingMode === "statement" && !wallet.billingDay) {
    throw new InstallmentError(`${wallet.name} has no billing day. Use your own dates.`);
  }
  checkItems(input.items, input.interest);

  return { wallet, name };
}

function paidByNumber(tx: Reader, planId: string): Paid {
  const rows = tx
    .select({ number: installmentItems.number, amount: installmentPayments.amount })
    .from(installmentPayments)
    .innerJoin(installmentItems, eq(installmentPayments.itemId, installmentItems.id))
    .where(eq(installmentItems.planId, planId))
    .all();

  return rows.reduce<Record<number, number>>((paid, row) => {
    paid[row.number] = (paid[row.number] ?? 0) + row.amount;
    return paid;
  }, {});
}

/** Principal the wallet's other plans still have to collect. */
function outstandingPrincipal(tx: Reader, walletId: string) {
  const plans = tx
    .select()
    .from(installmentPlans)
    .where(eq(installmentPlans.walletId, walletId))
    .all();

  return sum(
    plans.map((plan) => {
      const items = tx
        .select()
        .from(installmentItems)
        .where(eq(installmentItems.planId, plan.id))
        .all();

      return getScheduleTotals(items, new Date(), paidByNumber(tx, plan.id)).principal;
    }),
  );
}

/** One debt can't stand behind two plans. */
function checkDebtCovers(tx: Reader, walletId: string, amount: number) {
  const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get()!;

  if (outstandingPrincipal(tx, walletId) + amount > -wallet.balance) {
    throw new InstallmentError(
      `${wallet.name}'s used credit doesn't cover this and its other installments.`,
    );
  }
}

function insertPlan(
  tx: Pick<Database, "insert">,
  input: PlanInput,
  plan: Pick<
    typeof installmentPlans.$inferInsert,
    | "name"
    | "origin"
    | "totalMonths"
    | "purchaseTransactionId"
    | "openingAdjustmentId"
    | "upfrontFeeTransactionId"
    | "downPaymentTransactionId"
    | "processingFee"
  >,
  now: number,
) {
  const { interest } = input;
  const stamps = { createdAt: now, updatedAt: now };

  tx.insert(installmentPlans)
    .values({
      ...plan,
      ...stamps,
      id: input.id,
      walletId: input.walletId,
      principalAmount: sum(input.items.map((item) => item.principalAmount)),
      interestType: interest.type,
      interestValue:
        interest.type === "fixed"
          ? interest.amount
          : interest.type === "rate"
            ? interest.basisPoints
            : 0,
      rateBasis: interest.type === "rate" ? interest.basis : null,
      scheduleType: input.scheduleType,
      billingMode: input.billingMode,
    })
    .run();

  for (const item of input.items) {
    tx.insert(installmentItems)
      .values({ ...item, ...stamps, id: `${input.id}_${item.number}`, planId: input.id })
      .run();
  }
}

/**
 * A purchase paid in installments. The full price is the expense, recorded here
 * or already on the wallet; interest and scheduled fees come when billed.
 */
export async function createNewPlan(input: NewPlanInput, database: Database = db) {
  const { purchase, upfrontFee = 0, downPayment } = input;

  if (!Number.isSafeInteger(upfrontFee) || upfrontFee < 0) {
    throw new InstallmentError("Enter a valid processing fee.");
  }

  database.transaction((tx) => {
    const { name } = checkPlan(tx, input);

    if (input.items[0].number !== 1) {
      throw new InstallmentError("A new plan starts at the first payment.");
    }

    let entry;
    if ("transactionId" in purchase) {
      entry = tx
        .select()
        .from(transactions)
        .where(eq(transactions.id, purchase.transactionId))
        .get();

      if (!entry || entry.type !== "expense" || entry.walletId !== input.walletId) {
        throw new InstallmentError("Choose a purchase made with this wallet.");
      }
      if (hasRefunds(tx, [entry.id])) {
        throw new InstallmentError("This purchase was refunded, so it can't be paid in installments.");
      }
      if (findInstallmentLink(tx, entry.id)) {
        throw new InstallmentError("This purchase already belongs to an installment.");
      }
    }

    const amount = entry ? entry.amount : (purchase as { amount: number }).amount;

    if (sum(input.items.map((item) => item.principalAmount)) !== amount) {
      throw new InstallmentError("The principal of the payments must add up to the purchase.");
    }

    entry ??= insertEntry(tx, {
      ...(purchase as Exclude<NewPlanInput["purchase"], { transactionId: string }>),
      type: "expense",
      walletId: input.walletId,
    });

    if (input.items[0].billingDate < startOfDay(entry.date)) {
      throw new InstallmentError("The first payment can't be billed before the purchase.");
    }
    // Before the fee below, which is a separate debt.
    checkDebtCovers(tx, input.walletId, entry.amount);

    const fee =
      upfrontFee > 0
        ? insertEntry(tx, {
            id: `${input.id}_fee`,
            type: "expense",
            amount: upfrontFee,
            walletId: input.walletId,
            categoryId: ensureFeesCategory(tx),
            note: `Processing fee · ${name}`,
            date: entry.date,
          })
        : null;
    let down = null;
    if (downPayment) {
      if ("transactionId" in purchase) {
        throw new InstallmentError("A recorded purchase can't take a down payment.");
      }
      const from = tx.select().from(wallets).where(eq(wallets.id, downPayment.walletId)).get();
      if (!from || from.type === "credit") {
        throw new InstallmentError("Pay the down payment with cash, a bank or an e-wallet.");
      }
      // Its own expense, so the full price counts as spent and nothing counts twice.
      down = insertEntry(tx, {
        id: `${input.id}_down`,
        type: "expense",
        amount: downPayment.amount,
        walletId: from.id,
        categoryId: entry.categoryId!,
        subcategoryId: entry.subcategoryId,
        note: `Down payment · ${name}`,
        date: entry.date,
      });
    }
    const now = Date.now();

    insertPlan(
      tx,
      input,
      {
        name,
        origin: "new",
        downPaymentTransactionId: down?.id ?? null,
        totalMonths: input.items.length,
        purchaseTransactionId: entry.id,
        upfrontFeeTransactionId: fee?.id ?? null,
        processingFee: upfrontFee + sum(input.items.map((item) => item.feeAmount)),
      },
      now,
    );
  });
}

/**
 * A debt that began before Minto knew of it. It records no expense. When the
 * card's Used Credit doesn't have it yet, an adjustment adds the principal and
 * what was already billed; later interest and fees are added when billed.
 */
export async function createExistingPlan(input: ExistingPlanInput, database: Database = db) {
  database.transaction((tx) => {
    const { wallet, name } = checkPlan(tx, input);
    const { items, totalMonths } = input;

    if (!Number.isSafeInteger(totalMonths) || totalMonths < items[items.length - 1].number) {
      throw new InstallmentError("There are more payments than months.");
    }

    const principal = sum(items.map((item) => item.principalAmount));

    if (principal <= 0) throw new InstallmentError("Enter what is left to pay.");

    const same = tx
      .select()
      .from(installmentPlans)
      .where(eq(installmentPlans.walletId, input.walletId))
      .all()
      .some((plan) => {
        const first = tx
          .select()
          .from(installmentItems)
          .where(eq(installmentItems.planId, plan.id))
          .orderBy(asc(installmentItems.number))
          .get();

        return (
          plan.name.toLowerCase() === name.toLowerCase() &&
          plan.principalAmount === principal &&
          plan.totalMonths === totalMonths &&
          first?.billingDate === items[0].billingDate
        );
      });

    if (same) throw new InstallmentError("This installment was already added.");

    const now = Date.now();
    const { owed } = getScheduleTotals(items, new Date(now));
    let openingAdjustmentId: string | null = null;

    if (input.includedInUsedCredit) {
      checkDebtCovers(tx, input.walletId, owed);
    } else {
      const balance = wallet.balance - owed;
      if (!Number.isSafeInteger(balance)) throw new InstallmentError("Amount is too large.");

      openingAdjustmentId = `${input.id}_opening`;
      tx.insert(transactions)
        .values({
          id: openingAdjustmentId,
          type: "adjustment",
          amount: -owed,
          walletId: wallet.id,
          note: `Installment balance · ${name}`,
          date: now,
          createdAt: now,
          updatedAt: now,
        })
        .run();
      tx.update(wallets)
        .set({ balance, updatedAt: now })
        .where(eq(wallets.id, wallet.id))
        .run();
    }

    insertPlan(
      tx,
      input,
      {
        name,
        origin: "existing",
        totalMonths,
        openingAdjustmentId,
        processingFee: sum(items.map((item) => getNetAmounts(item).fee)),
      },
      now,
    );
  });
}

