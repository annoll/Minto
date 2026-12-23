/**
 * Date formatting in the device's time zone. Every function takes a `Date` or
 * a timestamp in milliseconds, which is how the database stores dates.
 */
import { DEFAULT_LOCALE } from "./format-number";

type DateInput = Date | number;

const formatters = new Map<string, Intl.DateTimeFormat>();

function format(
  date: DateInput,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }

  return formatter.format(date);
}

const STANDARD: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
};

/** Calendar days from one date to a later one, ignoring the time of day. */
export function daysBetween(from: DateInput, to: DateInput): number {
  const toDay = (value: DateInput) => {
    const d = new Date(value);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  };

  return Math.round((toDay(to) - toDay(from)) / 86_400_000);
}

/** "Dec 23, 2026" */
export function formatDate(date: DateInput, locale = DEFAULT_LOCALE): string {
  return format(date, locale, STANDARD);
}

/** "Dec 23", without the year. */
export function formatShortDate(date: DateInput, locale = DEFAULT_LOCALE): string {
  return format(date, locale, { month: "short", day: "numeric" });
}

/** "December 23, 2026" */
export function formatLongDate(date: DateInput, locale = DEFAULT_LOCALE): string {
  return format(date, locale, { month: "long", day: "numeric", year: "numeric" });
}

/** "December 2026" */
export function formatMonthYear(date: DateInput, locale = DEFAULT_LOCALE): string {
  return format(date, locale, { month: "long", year: "numeric" });
}

type RelativeOptions = {
  /** Defaults to now. Pass it in tests, or to keep a list consistent. */
  today?: DateInput;
  locale?: string;
};

/** "Today", "Yesterday", or the standard date. The words are English. */
export function formatRelativeDate(date: DateInput, options: RelativeOptions = {}): string {
  const { today = Date.now(), locale = DEFAULT_LOCALE } = options;
  const days = daysBetween(date, today);

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";

  return formatDate(date, locale);
}

/**
 * A heading for a list grouped by day: "Today", "Yesterday", then
 * "Monday, Dec 21", with the year added when it isn't this year.
 */
export function formatDayHeading(date: DateInput, options: RelativeOptions = {}): string {
  const { today = Date.now(), locale = DEFAULT_LOCALE } = options;
  const days = daysBetween(date, today);

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";

  const sameYear = new Date(date).getFullYear() === new Date(today).getFullYear();

  return format(date, locale, {
    weekday: "long",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/**
 * "Dec 1 – 15, 2026", "Nov 28 – Dec 5, 2026" or
 * "Dec 28, 2026 – Jan 3, 2027". Built by hand because Hermes may not have
 * `formatRange`; only English locales are shortened.
 */
export function formatDateRange(
  start: DateInput,
  end: DateInput,
  locale = DEFAULT_LOCALE,
): string {
  const from = new Date(start);
  const to = new Date(end);
  const fullEnd = formatDate(to, locale);

  if (daysBetween(from, to) === 0) return fullEnd;

  if (!locale.startsWith("en") || from.getFullYear() !== to.getFullYear()) {
    return `${formatDate(from, locale)} – ${fullEnd}`;
  }

  const shortFrom = formatShortDate(from, locale);

  return from.getMonth() === to.getMonth()
    ? `${shortFrom} – ${to.getDate()}, ${to.getFullYear()}`
    : `${shortFrom} – ${fullEnd}`;
}
