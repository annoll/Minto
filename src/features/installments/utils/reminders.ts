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

export type Reminder = { id: string; planId: string; at: number; title: string; body: string };

/**
 * Android may deliver a little late, so a reminder just past its time is left
 * waiting instead of being cancelled.
 */
export const LATE_DELIVERY = 60 * 60 * 1000;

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
  const reminders: Reminder[] = [];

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
          planId: plan.id,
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

/** A notification already waiting on the phone. */
export type ScheduledReminder = {
  identifier: string;
  content: { title?: string | null; body?: string | null; data?: Record<string, unknown> | null };
};

/**
 * What to change so the phone holds exactly the reminders wanted. Unchanged ones
 * are left alone. `wanted` is built from `now - LATE_DELIVERY`.
 */
export function diffReminders(
  scheduled: readonly ScheduledReminder[],
  wanted: readonly Reminder[],
  now: number,
) {
  const ours = new Map(
    scheduled
      .filter((entry) => entry.identifier.startsWith("installment:"))
      .map((entry) => [entry.identifier, entry.content]),
  );
  const keep = new Set<string>();
  const schedule: Reminder[] = [];

  for (const reminder of wanted) {
    const current = ours.get(reminder.id);
    const same =
      current?.data?.at === reminder.at &&
      current.data?.planId === reminder.planId &&
      current.title === reminder.title &&
      current.body === reminder.body;

    if (same) keep.add(reminder.id);
    // Scheduling an id again replaces it.
    else if (reminder.at > now) {
      keep.add(reminder.id);
      schedule.push(reminder);
    }
  }

  return { cancel: [...ours.keys()].filter((id) => !keep.has(id)), schedule };
}
