/** The calendar week, month or year that is still running, in local time. */
export type Period = "week" | "month" | "year";

/** The first moment of the period `now` is in. A week starts on Monday. */
export function getPeriodStart(period: Period, now: number = Date.now()): number {
  const date = new Date(now);
  const year = date.getFullYear();

  if (period === "year") return new Date(year, 0, 1).getTime();
  if (period === "month") return new Date(year, date.getMonth(), 1).getTime();

  // `getDay` counts from Sunday, so Monday is moved to zero.
  const sinceMonday = (date.getDay() + 6) % 7;

  return new Date(year, date.getMonth(), date.getDate() - sinceMonday).getTime();
}

/** The last millisecond of the period `now` is in. */
export function getPeriodEnd(period: Period, now: number = Date.now()): number {
  const start = new Date(getPeriodStart(period, now));
  const year = start.getFullYear();
  const month = start.getMonth();
  const next =
    period === "year"
      ? new Date(year + 1, 0, 1)
      : period === "month"
        ? new Date(year, month + 1, 1)
        : new Date(year, month, start.getDate() + 7);

  return next.getTime() - 1;
}

/** The first moment of the day `now` is in. */
export function getDayStart(now: number = Date.now()): number {
  const date = new Date(now);

  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}
