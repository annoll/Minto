/** From this share of the limit used, the meter turns to a warning color. */
export const CREDIT_WARNING_PERCENT = 75;

export type CreditUsageLevel = "normal" | "warning" | "danger";

export type CreditUsage = {
  /** Amount owed, in centavos. Never negative. */
  used: number;
  /** The limit in centavos, or null when none was set. */
  limit: number | null;
  /** Limit minus used. Negative when over the limit. Null without a limit. */
  available: number | null;
  /** Share of the limit used, from 0 to 100. Null without a limit. */
  percent: number | null;
  level: CreditUsageLevel;
};

/**
 * A credit wallet keeps what is owed as a negative balance, so the used
 * credit is the balance flipped. A positive balance (overpaid) counts as 0 used.
 */
export function getCreditUsage(balance: number, creditLimit: number | null): CreditUsage {
  const used = balance < 0 ? -balance : 0;

  if (creditLimit === null || creditLimit <= 0) {
    return { used, limit: null, available: null, percent: null, level: "normal" };
  }

  const percent = Math.min((used * 100) / creditLimit, 100);

  let level: CreditUsageLevel = "normal";
  if (used >= creditLimit) level = "danger";
  else if (percent >= CREDIT_WARNING_PERCENT) level = "warning";

  return { used, limit: creditLimit, available: creditLimit - used, percent, level };
}
