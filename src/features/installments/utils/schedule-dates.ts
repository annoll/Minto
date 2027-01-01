import { getStatementDates } from "../../wallets/utils/statement-dates";
import { InstallmentError, type ScheduleDate } from "./types";

function checkDay(label: string, day: number) {
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new InstallmentError(`${label} must be from 1 to 31.`);
  }
}

function checkCount(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 600) {
    throw new InstallmentError("Enter a number of months from 1 to 600.");
  }
}

function checkDate(date: Date) {
  if (Number.isNaN(date.getTime())) throw new InstallmentError("Choose a valid date.");
}

/** Consecutive statement closings, the first one on `from` or after it. */
export function getStatementSchedule({
  billingDay,
  dueDay,
  from,
  count,
}: {
  billingDay: number;
  dueDay: number | null;
  from: Date;
  count: number;
}): ScheduleDate[] {
  checkDay("Billing day", billingDay);
  if (dueDay !== null) checkDay("Due day", dueDay);
  checkCount(count);
  checkDate(from);

  const dates: ScheduleDate[] = [];
  let after = from;

  for (let index = 0; index < count; index += 1) {
    const { closes, due } = getStatementDates(billingDay, dueDay, after);
    dates.push({ billingDate: closes!, dueDate: due });
    after = new Date(closes!.getFullYear(), closes!.getMonth(), closes!.getDate() + 1);
  }

  return dates;
}

/**
 * Monthly dates of the plan's own, billed on the day they are due. A day a
 * month doesn't have becomes its last day, and comes back the month after.
 */
export function getMonthlySchedule(firstDue: Date, count: number): ScheduleDate[] {
  checkDate(firstDue);
  checkCount(count);

  return Array.from({ length: count }, (_, index) => {
    const year = firstDue.getFullYear();
    const month = firstDue.getMonth() + index;
    const last = new Date(year, month + 1, 0).getDate();
    const date = new Date(year, month, Math.min(firstDue.getDate(), last));

    return { billingDate: date, dueDate: date };
  });
}
