/**
 * What is owed on a schedule, and what an early settlement leaves out. Interest
 * and fees are owed only once billed; principal is owed from the start.
 */
import { InstallmentError, type ScheduleItem } from "./types";

/**
 * An item's amounts after refunds and then the waiver, which takes interest,
 * then fees, then principal.
 */
export function getNetAmounts(item: ScheduleItem) {
  const fullInterest = item.interestAmount - (item.refundedInterest ?? 0);
  const interest = Math.max(fullInterest - item.waivedAmount, 0);
  const fromFee = Math.max(item.waivedAmount - fullInterest, 0);
  const fee = Math.max(item.feeAmount - fromFee, 0);
  const fromPrincipal = Math.max(fromFee - item.feeAmount, 0);

  return {
    principal: Math.max(item.principalAmount - (item.refundedPrincipal ?? 0) - fromPrincipal, 0),
    interest,
    fee,
  };
}

/** Billed from the day after the billing date, as that day is still open. */
export function isBilled(item: ScheduleItem, today: Date) {
  return item.billingDate < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
}

/** What is left of one item. Payments cover interest and fees before principal. */
function getLeft(item: ScheduleItem, paid: number, today: Date) {
  const net = getNetAmounts(item);
  const billed = isBilled(item, today);
  const charges = billed ? net.interest + net.fee : 0;

  return {
    billed,
    charges: Math.max(charges - paid, 0),
    principal: Math.max(net.principal - Math.max(paid - charges, 0), 0),
    futureInterest: billed ? 0 : net.interest,
    futureFees: billed ? 0 : net.fee,
  };
}

/** Payments by item number. */
export type Paid = Readonly<Record<number, number>>;

/**
 * The debt today, and apart from it the interest and fees still to be billed,
 * which are neither debt nor expense yet.
 */
export function getScheduleTotals(
  items: readonly ScheduleItem[],
  today: Date,
  paid: Paid = {},
) {
  const totals = { principal: 0, billedCharges: 0, futureInterest: 0, futureFees: 0 };

  for (const item of items) {
    const left = getLeft(item, paid[item.number] ?? 0, today);
    totals.principal += left.principal;
    totals.billedCharges += left.charges;
    totals.futureInterest += left.futureInterest;
    totals.futureFees += left.futureFees;
  }

  return { ...totals, owed: totals.principal + totals.billedCharges };
}

/**
 * Settling early for the amount the provider really asks. Unbilled interest and
 * fees are waived. Paying less than the debt is a discount, taken off the last
 * payments first; paying more is a charge to record.
 */
export function calculateSettlement(
  items: readonly ScheduleItem[],
  amount: number,
  today: Date,
  paid: Paid = {},
) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new InstallmentError("Enter a valid amount.");
  }

  const { owed } = getScheduleTotals(items, today, paid);
  if (owed === 0) throw new InstallmentError("There is nothing left to settle.");

  let discount = Math.max(owed - amount, 0);
  const settled = [...items]
    .sort((a, b) => b.number - a.number)
    .map((item) => {
      const left = getLeft(item, paid[item.number] ?? 0, today);
      const forgiven = Math.min(discount, left.principal + left.charges);
      discount -= forgiven;

      return {
        ...item,
        waivedAmount: item.waivedAmount + left.futureInterest + left.futureFees + forgiven,
      };
    })
    .reverse();

  return {
    items: settled,
    owed,
    discount: Math.max(owed - amount, 0),
    extraCharge: Math.max(amount - owed, 0),
  };
}
