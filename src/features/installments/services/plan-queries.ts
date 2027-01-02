/** Plans as the screens show them. */
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../../../db/client";
import {
  categories,
  installmentPayments,
  installmentPlans,
  refunds,
  transactions,
  wallets,
} from "../../../db/schema";
import { summarizePlan } from "../utils/plan-summary";
import { getItemStatus, listWalletItems } from "./item-status";

type Database = typeof db;

/** Every plan, newest first, or one wallet's. */
export function listPlans(walletId?: string, database: Database = db, now = Date.now()) {
  const rows = database
    .select({ plan: installmentPlans, wallet: wallets })
    .from(installmentPlans)
    .innerJoin(wallets, eq(installmentPlans.walletId, wallets.id))
    .where(walletId ? eq(installmentPlans.walletId, walletId) : undefined)
    .orderBy(desc(installmentPlans.createdAt), desc(installmentPlans.id))
    .all();
  const today = new Date(now);
  const byWallet = new Map<string, ReturnType<typeof listWalletItems>>();

  return rows.map(({ plan, wallet }) => {
    if (!byWallet.has(wallet.id)) byWallet.set(wallet.id, listWalletItems(database, wallet.id));

    const items = byWallet
      .get(wallet.id)!
      .filter((item) => item.planId === plan.id)
      .sort((a, b) => a.number - b.number)
      .map((item) => ({ ...item, status: getItemStatus(item, item.paid, today) }));

    return { ...plan, wallet, items, summary: summarizePlan(plan, items, today) };
  });
}

export type PlanView = ReturnType<typeof listPlans>[number];

/** One plan with its purchase and every payment made towards it, or null. */
export function getPlan(id: string, database: Database = db) {
  const row = database.select().from(installmentPlans).where(eq(installmentPlans.id, id)).get();

  if (!row) return null;

  const plan = listPlans(row.walletId, database).find((entry) => entry.id === id)!;
  const findEntry = (entryId: string | null) =>
    entryId
      ? database.select().from(transactions).where(eq(transactions.id, entryId)).get()
      : undefined;
  const purchase = findEntry(plan.purchaseTransactionId);
  const category = purchase?.categoryId
    ? database.select().from(categories).where(eq(categories.id, purchase.categoryId)).get()
    : undefined;
  const numbers = new Map(plan.items.map((item) => [item.id, item.number]));
  const shares = plan.items.length
    ? database
        .select({ share: installmentPayments, entry: transactions, from: wallets.name })
        .from(installmentPayments)
        .innerJoin(transactions, eq(installmentPayments.transactionId, transactions.id))
        .innerJoin(wallets, eq(transactions.walletId, wallets.id))
        .where(inArray(installmentPayments.itemId, [...numbers.keys()]))
        .orderBy(desc(transactions.date), desc(transactions.createdAt))
        .all()
    : [];
  const payments = new Map<
    string,
    {
      transactionId: string;
      date: number;
      sourceWalletId: string;
      sourceName: string;
      /** The whole transfer, which may pay more than this plan. */
      amount: number;
      /** The part that went to this plan. */
      applied: number;
      numbers: number[];
      isSettlement: boolean;
    }
  >();

  for (const { share, entry, from } of shares) {
    const payment = payments.get(entry.id) ?? {
      transactionId: entry.id,
      date: entry.date,
      sourceWalletId: entry.walletId,
      sourceName: from,
      amount: entry.amount,
      applied: 0,
      numbers: [],
      isSettlement: entry.id === plan.settlementTransactionId,
    };
    payment.applied += share.amount;
    payment.numbers.push(numbers.get(share.itemId)!);
    payment.numbers.sort((a, b) => a - b);
    payments.set(entry.id, payment);
  }

  const settlement = findEntry(plan.settlementTransactionId);
  const settlementShares = new Map<string, number>();
  for (const { share } of shares) {
    if (share.transactionId === plan.settlementTransactionId) {
      settlementShares.set(share.itemId, share.amount);
    }
  }

  return {
    ...plan,
    /** The wallet the settlement was paid from, when anything was paid. */
    settlementSourceId: settlement?.walletId ?? null,
    /** The schedule as it was before settling, for correcting the settlement. */
    beforeSettlement: plan.items.map((item) => ({
      ...item,
      billingDate: item.originalBillingDate ?? item.billingDate,
      waivedAmount: item.originalBillingDate === null ? item.waivedAmount : 0,
      paid: item.paid - (settlementShares.get(item.id) ?? 0),
    })),
    purchase,
    category,
    downPayment: findEntry(plan.downPaymentTransactionId)?.amount ?? 0,
    upfrontFee: findEntry(plan.upfrontFeeTransactionId)?.amount ?? 0,
    payments: [...payments.values()],
  };
}

export type PlanDetails = NonNullable<ReturnType<typeof getPlan>>;

/** What a payment on a card can settle today: everything billed and unpaid. */
export function getBilledUnpaid(walletId: string, database: Database = db, now = Date.now()) {
  const today = new Date(now).setHours(0, 0, 0, 0);

  return listWalletItems(database, walletId).reduce((total, item) => {
    const owed = item.principalAmount + item.interestAmount + item.feeAmount - item.waivedAmount;

    return item.billingDate < today ? total + Math.max(owed - item.paid, 0) : total;
  }, 0);
}

/** Card expenses that aren't an installment yet, newest first, for linking. */
export function listLinkablePurchases(walletId: string, database: Database = db) {
  const refunded = database.select().from(refunds).all().map((row) => row.purchaseTransactionId);
  const taken = new Set([
    ...refunded,
    ...database
      .select()
      .from(installmentPlans)
      .all()
      .flatMap((plan) => [plan.purchaseTransactionId, plan.upfrontFeeTransactionId]),
  ]);

  return database
    .select()
    .from(transactions)
    .where(eq(transactions.walletId, walletId))
    .orderBy(desc(transactions.date))
    .all()
    .filter((entry) => entry.type === "expense" && !taken.has(entry.id) && !entry.id.endsWith("_charge"))
    .slice(0, 30);
}
