/** Calendar months in the device's time zone, as keys such as "2026-12". */
import { formatMonthYear } from "./format-date";

export function toMonthKey(date: Date | number): string {
  const value = new Date(date);

  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
}

/** The month before the one `today` is in. */
export function previousMonthKey(today: Date | number = Date.now()): string {
  const value = new Date(today);

  return toMonthKey(new Date(value.getFullYear(), value.getMonth() - 1, 1));
}

/** "This month", "Last month", or "October 2026". */
export function formatMonthKey(key: string, today: Date | number = Date.now()): string {
  if (key === toMonthKey(today)) return "This month";
  if (key === previousMonthKey(today)) return "Last month";

  const [year, month] = key.split("-").map(Number);

  return formatMonthYear(new Date(year!, month! - 1, 1));
}
