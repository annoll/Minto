import { formatCurrency } from "../../../lib/utils/format-currency";
import { parseMoneyToCentavos } from "./parse-money";

/**
 * Reads the typed transfer amount. `amount` is integer centavos, and null
 * until it can be transferred. `error` is only set when there is something to
 * say, so an empty field or a half-typed "0." stays quiet. Pass `owed` when
 * paying a card, which can't be paid more than that.
 */
export function checkTransferAmount(
  input: string,
  balance: number,
  owed?: number,
): { amount: number | null; error?: string } {
  const amount = parseMoneyToCentavos(input);

  if (amount === null) return { amount: null, error: "Enter a valid amount." };
  if (amount === 0) return { amount: null };
  if (amount > balance) {
    return { amount: null, error: `Only ${formatCurrency(balance)} available.` };
  }

  if (owed !== undefined && amount > owed) {
    return { amount: null, error: `Only ${formatCurrency(owed)} is owed.` };
  }

  return { amount };
}
