/** Which notifications to schedule for the payments still to be made. */
import { formatCurrency } from "../../../lib/utils/format-currency";
import { formatShortDate } from "../../../lib/utils/format-date";
import { getDueDay, getItemTotal, type PaidItem } from "./plan-summary";

export type ReminderSettings = {
  enabled: boolean;
  before: boolean;
  onDue: boolean;
  overdue: boolean;
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: true,
  before: true,
  onDue: true,
  overdue: true,
};

type ReminderPlan = {
  id: string;
  name: string;
  summary: { state: string };
  items: readonly (PaidItem & { id: string })[];
};

/** The phone keeps only so many; the soonest matter. */
const LIMIT = 48;

export function buildReminders(
  plans: readonly ReminderPlan[],
  settings: ReminderSettings,
  now: number,
) {
  if (!settings.enabled) return [];

  const kinds = [
    { key: "before", days: -3, on: settings.before },
    { key: "due", days: 0, on: settings.onDue },
    { key: "overdue", days: 1, on: settings.overdue },
  ] as const;
  const reminders: { id: string; at: number; title: string; body: string }[] = [];

  for (const plan of plans) {
    if (plan.summary.state !== "active") continue;

    for (const item of plan.items) {
      const left = getItemTotal(item) - item.paid;
      if (left <= 0) continue;

      const due = new Date(getDueDay(item));
      for (const kind of kinds) {
        // Nine in the morning, local time.
        const at = new Date(due.getFullYear(), due.getMonth(), due.getDate() + kind.days, 9).getTime();
        if (!kind.on || at <= now) continue;

        const amount = formatCurrency(left);
        reminders.push({
          id: `installment:${item.id}:${kind.key}`,
          at,
          title:
            kind.key === "before"
              ? `${plan.name} is due in 3 days`
              : kind.key === "due"
                ? `${plan.name} is due today`
                : `${plan.name} is overdue`,
          body:
            kind.key === "overdue"
              ? `${amount} was due ${formatShortDate(due)}.`
              : `${amount} due ${formatShortDate(due)}.`,
        });
      }
    }
  }

  return reminders.sort((a, b) => a.at - b.at).slice(0, LIMIT);
}
