/**
 * Number formatting. Grouping, decimals and percentages use `Intl`. Compact
 * numbers are built by hand, because `notation: "compact"` isn't reliable on
 * Hermes (the React Native engine).
 */

/** Minto is in English and uses Philippine conventions unless told otherwise. */
export const DEFAULT_LOCALE = "en-PH";

const formatters = new Map<string, Intl.NumberFormat>();

/** Creating a formatter is slow, so each kind is made once and reused. */
export function getNumberFormatter(
  locale: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }

  return formatter;
}

const COMPACT_UNITS = [
  { size: 1, suffix: "" },
  { size: 1_000, suffix: "K" },
  { size: 1_000_000, suffix: "M" },
  { size: 1_000_000_000, suffix: "B" },
];

/** Shrinks a number to at most one decimal and a suffix: 1250 is 1.3 and "K". */
export function toCompactParts(value: number): { scaled: number; suffix: string } {
  const absolute = Math.abs(value);
  const roundTo = (size: number) => Math.round((absolute / size) * 10) / 10;

  let index = COMPACT_UNITS.length - 1;
  while (index > 0 && absolute < COMPACT_UNITS[index].size) index -= 1;

  // 999,950 rounds to "1000K", which should read "1M".
  if (roundTo(COMPACT_UNITS[index].size) >= 1000 && index < COMPACT_UNITS.length - 1) {
    index += 1;
  }

  const { size, suffix } = COMPACT_UNITS[index];
  const scaled = roundTo(size);

  return { scaled: value < 0 && scaled !== 0 ? -scaled : scaled, suffix };
}

type NumberOptions = {
  locale?: string;
  minimumDecimals?: number;
  maximumDecimals?: number;
};

/** "1,234,567.89". Shows up to two decimals unless told otherwise. */
export function formatNumber(value: number, options: NumberOptions = {}): string {
  const { locale = DEFAULT_LOCALE, minimumDecimals = 0, maximumDecimals = 2 } = options;

  return getNumberFormatter(locale, {
    minimumFractionDigits: minimumDecimals,
    maximumFractionDigits: Math.max(minimumDecimals, maximumDecimals),
  }).format(value);
}

/** A fixed number of decimals: `formatDecimal(5)` is "5.00". */
export function formatDecimal(value: number, decimals = 2, locale?: string): string {
  return formatNumber(value, {
    locale,
    minimumDecimals: decimals,
    maximumDecimals: decimals,
  });
}

/** "950", "1.2K", "3.5M", "2B". */
export function formatCompactNumber(value: number, locale?: string): string {
  const { scaled, suffix } = toCompactParts(value);

  return `${formatNumber(scaled, { locale, maximumDecimals: 1 })}${suffix}`;
}

/** Takes a value out of 100, not a fraction: `formatPercent(75)` is "75%". */
export function formatPercent(
  value: number,
  options: { locale?: string; maximumDecimals?: number } = {},
): string {
  const { locale = DEFAULT_LOCALE, maximumDecimals = 0 } = options;

  return getNumberFormatter(locale, {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: maximumDecimals,
  }).format(value / 100);
}
