/** What was paid towards each item, and where that leaves it. */
import { asc, eq } from "drizzle-orm";
import type { db } from "../../../db/client";
import { installmentItems, installmentPayments, installmentPlans } from "../../../db/schema";
import { getNetAmounts, isBilled } from "../utils/amounts";
import type { ScheduleItem } from "../utils/types";

type Reader = Pick<typeof db, "select">;

export type ItemStatus = "upcoming" | "billed" | "partial" | "overdue" | "paid" | "waived";

/** Overdue wins over partly paid: `paid` still says how much came in. */
export function getItemStatus(item: ScheduleItem, paid: number, today: Date): ItemStatus {
  const net = getNetAmounts(item);
  const owed = net.principal + net.interest + net.fee;

  if (owed === 0 && paid === 0) return "waived";
  if (paid >= owed) return "paid";

  const startOfToday = new Date(today).setHours(0, 0, 0, 0);
  if (isBilled(item, today) && item.dueDate !== null && item.dueDate < startOfToday) {
    return "overdue";
  }
  if (paid > 0) return "partial";

  return isBilled(item, today) ? "billed" : "upcoming";
}

/** Every item of a wallet's plans with what was paid, oldest billing first. */
export function listWalletItems(tx: Reader, walletId: string) {
  const items = tx
    .select({ item: installmentItems })
    .from(installmentItems)
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(eq(installmentPlans.walletId, walletId))
    .orderBy(
      asc(installmentItems.billingDate),
      asc(installmentPlans.createdAt),
      asc(installmentPlans.id),
      asc(installmentItems.number),
    )
    .all();
  const payments = tx
    .select({ itemId: installmentPayments.itemId, amount: installmentPayments.amount })
    .from(installmentPayments)
    .innerJoin(installmentItems, eq(installmentPayments.itemId, installmentItems.id))
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(eq(installmentPlans.walletId, walletId))
    .all();
  const paid = new Map<string, number>();

  for (const payment of payments) {
    paid.set(payment.itemId, (paid.get(payment.itemId) ?? 0) + payment.amount);
  }

  return items.map(({ item }) => ({ ...item, paid: paid.get(item.id) ?? 0 }));
}
