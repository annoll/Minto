import { parseMoneyToCentavos } from "./parse-money";

/**
 * Turns the "new balance" field into integer centavos. `balance` is set only
 * when it can be saved, which means it differs from the current one. An empty
 * field stays quiet rather than counting as zero.
 */
export function checkNewBalance(
  input: string,
  current: number,
): { balance: number | null; error?: string } {
  if (input.trim() === "" || input.trim() === ".") return { balance: null };

  const balance = parseMoneyToCentavos(input);

  if (balance === null) return { balance: null, error: "Enter a valid amount." };

  return { balance: balance === current ? null : balance };
}
