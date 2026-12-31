import { formatCurrency } from "../../../lib/utils";
import type { Wallet } from "../types";
import { getCreditUsage } from "./credit-usage";

/** What is said about a wallet's money, on or above its card. */
export function getCardAmount(wallet: Wallet) {
  // A credit wallet shows what is used, not the signed balance.
  if (wallet.type !== "credit") return { amount: wallet.balance, amountLabel: "Balance" };

  const { used, available, level } = getCreditUsage(wallet.balance, wallet.creditLimit);

  return {
    amount: used,
    amountLabel: "Used credit",
    level,
    note:
      available === null
        ? undefined
        : available >= 0
          ? `${formatCurrency(available)} left`
          : `${formatCurrency(-available)} over limit`,
  };
}
