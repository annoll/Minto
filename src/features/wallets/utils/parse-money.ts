const MAX_WHOLE_DIGITS = 12;

/**
 * Turns what the user typed ("1,250.5") into integer centavos (125050).
 * Works on the string itself so no floating point is involved.
 * An empty field counts as zero. Returns null for anything invalid.
 */
export function parseMoneyToCentavos(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, "");

  if (cleaned === "" || cleaned === ".") {
    return 0;
  }

  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(cleaned);

  if (!match) {
    return null;
  }

  const whole = match[1] ?? "";
  const fraction = (match[2] ?? "").padEnd(2, "0");

  if (whole.length > MAX_WHOLE_DIGITS) {
    return null;
  }

  return Number(whole || "0") * 100 + Number(fraction);
}
