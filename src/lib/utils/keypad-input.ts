import { formatNumber } from "./format-number";

/**
 * Editing rules for a money value typed on a keypad. The value is the same
 * plain text `MoneyInput` holds ("1250.5"): digits, one optional decimal point
 * and up to two decimal places.
 */
export type KeypadKey =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "."
  | "backspace"
  | "clear";

/** Matches the largest amount the money parser accepts. */
const MAX_WHOLE_DIGITS = 12;
const MAX_DECIMALS = 2;

/** The value after pressing `key`. A key that isn't allowed changes nothing. */
export function applyKeypadKey(value: string, key: KeypadKey): string {
  if (key === "clear") return "";
  if (key === "backspace") return value.slice(0, -1);

  const [whole = "", decimals] = value.split(".");

  if (key === ".") {
    return decimals === undefined ? `${value || "0"}.` : value;
  }

  if (decimals !== undefined) {
    return decimals.length < MAX_DECIMALS ? value + key : value;
  }

  // Avoids leading zeros like "05".
  if (whole === "0") return key;

  return whole.length < MAX_WHOLE_DIGITS ? value + key : value;
}

/** The typed value with thousands separators, keeping what is still being typed. */
export function formatTypedAmount(value: string): string {
  const [whole = "", decimals] = value.split(".");
  const grouped = formatNumber(Number(whole || "0"));

  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}
