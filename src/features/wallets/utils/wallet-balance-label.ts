import type { Wallet } from "../types";
import { formatCurrency } from "../../../lib/utils/format-currency";
import { getCreditUsage } from "./credit-usage";

/** What a wallet holds, or for a card what is owed on it. */
export function getWalletBalanceLabel(
  wallet: Pick<Wallet, "type" | "balance" | "creditLimit">,
): string {
  return wallet.type === "credit"
    ? `Owed ${formatCurrency(getCreditUsage(wallet.balance, wallet.creditLimit).used)}`
    : formatCurrency(wallet.balance);
}
