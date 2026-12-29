/** Turning amounts and dates into CSV text and back. No floating point money. */

/** "1234.50", from integer centavos. */
export function formatCsvAmount(centavos: number) {
  const absolute = Math.abs(centavos);
  const cents = String(absolute % 100).padStart(2, "0");

  return `${centavos < 0 ? "-" : ""}${Math.floor(absolute / 100)}.${cents}`;
}

/**
 * Integer centavos from text such as "1,234.50", "-₱80" or "(80.00)". Null when
 * it isn't clearly an amount, so a wrong number is never guessed.
 */
export function parseCsvAmount(input: string): number | null {
  let text = input.replace(/[\s\u00A0]/g, "").replace(/₱|PHP/gi, "");
  let negative = false;

  const bracketed = /^\((.*)\)$/.exec(text);
  if (bracketed) {
    negative = true;
    text = bracketed[1];
  }

  const signed = /^([+-])(.*)$/.exec(text);
  if (signed) {
    negative = negative || signed[1] === "-";
    text = signed[2];
  }

  // Commas only between groups of three, and at most two real decimals.
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d{0,2})0*)?$/.exec(text);
  if (!match || (match[1] === undefined && !match[2])) return null;

  const whole = Number((match[1] ?? "0").replace(/,/g, ""));
  const centavos = whole * 100 + Number((match[2] ?? "").padEnd(2, "0"));

  if (!Number.isSafeInteger(centavos)) return null;

  return negative ? -centavos : centavos;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** "2026-12-29 07:51", in the phone's time zone. */
export function formatCsvDate(time: number) {
  const date = new Date(time);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Which comes first in dates such as 03/04/2026. */
export type DateOrder = "mdy" | "dmy";

const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];

const TIME = String.raw`(?:(?:,?\s+|T)(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*([AaPp][Mm])?)?`;
const YEAR_FIRST = new RegExp(String.raw`^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${TIME}$`);
const YEAR_LAST = new RegExp(String.raw`^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})${TIME}$`);
const MONTH_NAME_FIRST = new RegExp(String.raw`^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})${TIME}$`);
const DAY_FIRST_NAME = new RegExp(String.raw`^(\d{1,2})[\s-]([A-Za-z]{3,})\.?,?[\s-](\d{4})${TIME}$`);

/** What the dates that start with a day or month suggest, and if there are any. */
export function detectDateOrder(values: readonly string[]) {
  let order: DateOrder = "mdy";
  let isUsed = false;

  for (const value of values) {
    const match = YEAR_LAST.exec(value.trim());
    if (!match) continue;
    isUsed = true;
    if (Number(match[1]) > 12) order = "dmy";
  }

  return { order, isUsed };
}

/** Milliseconds, or null if it isn't a real date. Without a time it is noon. */
export function parseCsvDate(input: string, order: DateOrder): number | null {
  const text = input.trim();
  let parts: { year: number; month: number; day: number; time: (string | undefined)[] };
  let match: RegExpExecArray | null;

  if ((match = YEAR_FIRST.exec(text))) {
    parts = { year: +match[1], month: +match[2], day: +match[3], time: match.slice(4) };
  } else if ((match = YEAR_LAST.exec(text))) {
    const [month, day] = order === "mdy" ? [+match[1], +match[2]] : [+match[2], +match[1]];
    const year = match[3].length === 2 ? 2000 + +match[3] : +match[3];
    parts = { year, month, day, time: match.slice(4) };
  } else if ((match = MONTH_NAME_FIRST.exec(text))) {
    const month = MONTHS.indexOf(match[1].slice(0, 3).toLowerCase()) + 1;
    parts = { year: +match[3], month, day: +match[2], time: match.slice(4) };
  } else if ((match = DAY_FIRST_NAME.exec(text))) {
    const month = MONTHS.indexOf(match[2].slice(0, 3).toLowerCase()) + 1;
    parts = { year: +match[3], month, day: +match[1], time: match.slice(4) };
  } else {
    return null;
  }

  const { year, month, day, time } = parts;
  const [hourText, minuteText, half] = time;
  let hour = hourText === undefined ? 12 : Number(hourText);
  const minute = Number(minuteText ?? 0);

  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half.toLowerCase() === "pm" ? 12 : 0);
  }
  if (year < 1970 || hour > 23 || minute > 59) return null;

  const date = new Date(year, month - 1, day, hour, minute);

  // A day such as Feb 30 rolls over into the next month.
  return date.getMonth() === month - 1 && date.getDate() === day ? date.getTime() : null;
}
