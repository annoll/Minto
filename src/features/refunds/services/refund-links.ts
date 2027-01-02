/** What a refund holds on to. Foreign keys aren't relied on, so services ask here. */
import { eq, inArray, or } from "drizzle-orm";
import type { db } from "../../../db/client";
import { refunds } from "../../../db/schema";

type Reader = Pick<typeof db, "select">;

/** "refund": a refund made this transaction. "refunded": it has refunds. */
export function findRefundLink(database: Reader, transactionId: string) {
  const made = database
    .select({ id: refunds.id })
    .from(refunds)
    .where(
      or(
        eq(refunds.debtTransactionId, transactionId),
        eq(refunds.walletTransactionId, transactionId),
      ),
    )
    .get();
  if (made) return "refund" as const;

  return hasRefunds(database, [transactionId]) ? ("refunded" as const) : null;
}

export function hasRefunds(database: Reader, transactionIds: readonly (string | null)[]) {
  const ids = transactionIds.filter((id): id is string => id !== null);

  return (
    ids.length > 0 &&
    !!database
      .select({ id: refunds.id })
      .from(refunds)
      .where(inArray(refunds.purchaseTransactionId, ids))
      .get()
  );
}
