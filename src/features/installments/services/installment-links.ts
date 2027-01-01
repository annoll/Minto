/**
 * What an installment plan holds on to. Foreign keys aren't relied on, so the
 * wallet and transaction services ask here before they delete or change a row.
 */
import { eq, or } from "drizzle-orm";
import type { db } from "../../../db/client";
import { installmentItems, installmentPayments, installmentPlans } from "../../../db/schema";

type Reader = Pick<typeof db, "select">;

export type InstallmentLink = "plan" | "charge" | "payment";

/** How an installment uses a transaction, or null when none does. */
export function findInstallmentLink(
  database: Reader,
  transactionId: string,
): InstallmentLink | null {
  const plan = database
    .select({ id: installmentPlans.id })
    .from(installmentPlans)
    .where(
      or(
        eq(installmentPlans.purchaseTransactionId, transactionId),
        eq(installmentPlans.openingAdjustmentId, transactionId),
        eq(installmentPlans.upfrontFeeTransactionId, transactionId),
        eq(installmentPlans.settlementTransactionId, transactionId),
        eq(installmentPlans.settlementFeeTransactionId, transactionId),
        eq(installmentPlans.settlementAdjustmentId, transactionId),
        eq(installmentPlans.downPaymentTransactionId, transactionId),
      ),
    )
    .get();
  if (plan) return "plan";

  const charge = database
    .select({ id: installmentItems.id })
    .from(installmentItems)
    .where(eq(installmentItems.chargeTransactionId, transactionId))
    .get();
  if (charge) return "charge";

  const payment = database
    .select({ id: installmentPayments.id })
    .from(installmentPayments)
    .where(eq(installmentPayments.transactionId, transactionId))
    .get();

  return payment ? "payment" : null;
}
