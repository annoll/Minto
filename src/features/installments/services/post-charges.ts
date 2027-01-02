/**
 * Records interest and fees as expenses once they are billed. There is no
 * background task: this runs when the app is opened or brought back, and
 * catches up on every billing date missed since.
 */
import { and, asc, eq, isNull, lt } from "drizzle-orm";
import { db } from "../../../db/client";
import { installmentItems, installmentPlans, transactions, wallets } from "../../../db/schema";
import { getNetAmounts } from "../utils/amounts";
import { ensureFeesCategory } from "./fees-category";

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

type Tx = Pick<typeof db, "select" | "insert" | "update">;

/**
 * `postDueCharges` for a caller that already has a database transaction open.
 * `asOf` leaves out what was billed from that day on, for a backdated settlement.
 */
export function postCharges(tx: Tx, now: number, asOf: number = now) {
  const due = tx
    .select({
      item: installmentItems,
      walletId: installmentPlans.walletId,
      name: installmentPlans.name,
      origin: installmentPlans.origin,
      addedAt: installmentPlans.createdAt,
    })
    .from(installmentItems)
    .innerJoin(installmentPlans, eq(installmentItems.planId, installmentPlans.id))
    .where(
      and(
        isNull(installmentItems.chargeTransactionId),
        // The billing day itself is still open.
        lt(installmentItems.billingDate, startOfDay(asOf)),
      ),
    )
    .orderBy(asc(installmentItems.billingDate))
    .all();
  let posted = 0;

  for (const { item, walletId, name, origin, addedAt } of due) {
    // Billed before an older debt was added: it came in with the balance.
    if (origin === "existing" && item.billingDate < startOfDay(addedAt)) continue;

    const { interest, fee } = getNetAmounts(item);
    const amount = interest + fee;
    if (amount <= 0) continue;

    const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();
    if (!wallet || !Number.isSafeInteger(wallet.balance - amount)) {
      throw new Error("A charge can't be added to its wallet.");
    }

    const id = `${item.id}_charge`;
    tx.insert(transactions)
      .values({
        id,
        type: "expense",
        amount,
        walletId,
        categoryId: ensureFeesCategory(tx),
        note: `${interest && fee ? "Interest & fee" : interest ? "Interest" : "Fee"} · ${name}`,
        date: item.billingDate,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    tx.update(wallets)
      .set({ balance: wallet.balance - amount, updatedAt: now })
      .where(eq(wallets.id, walletId))
      .run();
    tx.update(installmentItems)
      .set({ chargeTransactionId: id, updatedAt: now })
      .where(eq(installmentItems.id, item.id))
      .run();
    posted += 1;
  }

  return posted;
}

/**
 * Posts what is billed and not yet recorded, all or nothing, and says how many
 * it posted. An item keeps the id of its charge, so it is posted only once.
 * An archived wallet is charged too: the debt is real.
 */
export function postDueCharges(database: typeof db = db, now: number = Date.now()) {
  // Synchronous, as the Expo SQLite driver commits when the callback returns.
  return database.transaction((tx) => postCharges(tx, now));
}
