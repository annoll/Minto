/** A plan's totals and what comes next, from its items and what was paid. */
import { getNetAmounts, getScheduleTotals } from "./amounts";
import type { ScheduleItem } from "./types";

export type PaidItem = ScheduleItem & { paid: number };

export type PlanState = "active" | "completed" | "settled" | "cancelled";

const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

export const getItemTotal = (item: ScheduleItem) => {
  const net = getNetAmounts(item);

  return net.principal + net.interest + net.fee;
};

export function summarizePlan(
  plan: { settledAt: number | null; cancelledAt: number | null },
  items: readonly PaidItem[],
  today: Date,
) {
  const paid = total(items.map((item) => item.paid));
  const owing = items.filter((item) => item.paid < getItemTotal(item));
  const state: PlanState =
    plan.cancelledAt !== null
      ? "cancelled"
      : plan.settledAt !== null
        ? "settled"
        : owing.length === 0
          ? "completed"
          : "active";
  const totals = getScheduleTotals(
    items,
    today,
    Object.fromEntries(items.map((item) => [item.number, item.paid])),
  );
  const net = items.map(getNetAmounts);

  return {
    state,
    paid,
    /** Owed today: principal still to pay and what was billed on top. */
    remaining: totals.owed,
    /** Not billed yet, so neither debt nor expense. */
    futureCharges: state === "active" ? totals.futureInterest + totals.futureFees : 0,
    principal: total(net.map((item) => item.principal)),
    interest: total(net.map((item) => item.interest)),
    fees: total(net.map((item) => item.fee)),
    waived: total(items.map((item) => item.waivedAmount)),
    next: state === "active" ? owing[0] ?? null : null,
    paidCount: items.filter((item) => getItemTotal(item) > 0 && item.paid >= getItemTotal(item)).length,
  };
}

/** The day a payment has to be made by. */
export const getDueDay = (item: ScheduleItem) => item.dueDate ?? item.billingDate;

type Summarized<Item extends PaidItem> = {
  items: readonly Item[];
  summary: ReturnType<typeof summarizePlan>;
};

/** The numbers at the top of the installments screen, and what is due next. */
export function buildOverview<Item extends PaidItem, Plan extends Summarized<Item>>(
  plans: readonly Plan[],
  count = 3,
) {
  const active = plans.filter((plan) => plan.summary.state === "active");

  return {
    active,
    remaining: total(active.map((plan) => plan.summary.remaining)),
    futureCharges: total(active.map((plan) => plan.summary.futureCharges)),
    // One payment of each plan: what a month asks for.
    monthly: total(active.map((plan) => getItemTotal(plan.summary.next!))),
    upcoming: active
      .flatMap((plan) =>
        plan.items
          .filter((item) => item.paid < getItemTotal(item))
          .map((item) => ({ plan, item })),
      )
      .sort((a, b) => getDueDay(a.item) - getDueDay(b.item))
      .slice(0, count),
  };
}
