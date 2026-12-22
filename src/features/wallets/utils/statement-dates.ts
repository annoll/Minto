const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

/** The given day of a month. A day the month doesn't have (31 in April) becomes its last day. */
function dateInMonth(year: number, month: number, day: number) {
  // `new Date(year, month, ...)` rolls months over, so "month 12" is January next year.
  const first = new Date(year, month, 1);

  return new Date(
    first.getFullYear(),
    first.getMonth(),
    Math.min(day, daysInMonth(first.getFullYear(), first.getMonth())),
  );
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The next date, today included, that falls on the given day of the month. */
function nextOccurrence(day: number, today: Date) {
  const start = startOfDay(today);
  const thisMonth = dateInMonth(start.getFullYear(), start.getMonth(), day);

  return thisMonth >= start
    ? thisMonth
    : dateInMonth(start.getFullYear(), start.getMonth() + 1, day);
}

export type StatementDates = {
  /** When the next statement closes. Null when no statement day is set. */
  closes: Date | null;
  /** When the payment for that statement is due. Null when no due day is set. */
  due: Date | null;
};

/**
 * The next statement closing date and the due date that goes with it. The
 * payment is due in the same month as the statement when the due day comes
 * after the statement day, and in the following month otherwise. Without a
 * statement day, the due date is just the next time the due day comes around.
 */
export function getStatementDates(
  billingDay: number | null,
  dueDay: number | null,
  today: Date,
): StatementDates {
  const closes = billingDay ? nextOccurrence(billingDay, today) : null;

  if (!dueDay) return { closes, due: null };
  if (!closes || !billingDay) return { closes, due: nextOccurrence(dueDay, today) };

  const monthOffset = dueDay > billingDay ? 0 : 1;

  return {
    closes,
    due: dateInMonth(closes.getFullYear(), closes.getMonth() + monthOffset, dueDay),
  };
}

/** "Jan 5", "Feb 14". */
export function formatShortDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

/** Whole days from one date to a later one, ignoring the time of day. */
export function daysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());

  return Math.round((end - start) / 86_400_000);
}
