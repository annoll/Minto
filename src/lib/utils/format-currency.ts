import { DEFAULT_LOCALE, getNumberFormatter, toCompactParts } from "./format-number";

export const DEFAULT_CURRENCY = "PHP";

type CurrencyOptions = {
  /** An ISO 4217 code, such as "PHP" or "USD". */
  currency?: string;
  locale?: string;
  /** Shortens large amounts: "₱12.5K". */
  compact?: boolean;
};

/**
 * Formats money. The amount is always in integer centavos (hundredths), the
 * same as it is stored. It is divided only here, for display.
 */
export function formatCurrency(centavos: number, options: CurrencyOptions = {}): string {
  const {
    currency = DEFAULT_CURRENCY,
    locale = DEFAULT_LOCALE,
    compact = false,
  } = options;
  const amount = centavos / 100;

  if (compact) {
    const { scaled, suffix } = toCompactParts(amount);

    // Amounts under a thousand are short enough to show in full.
    if (suffix) {
      const text = getNumberFormatter(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
      }).format(scaled);

      // The suffix goes after the last digit, wherever the symbol sits.
      return text.replace(/\d(?=\D*$)/, (digit) => `${digit}${suffix}`);
    }
  }

  return getNumberFormatter(locale, { style: "currency", currency }).format(amount);
}
