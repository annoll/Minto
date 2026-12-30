import { formatCurrency } from "../../../lib/utils";
import type { Wallet } from "../types";
import { getCreditUsage } from "./credit-usage";

/** What a wallet's card says about its money. */
export function getCardAmount(wallet: Wallet) {
  // A credit wallet shows what is used, not the signed balance.
  if (wallet.type !== "credit") return { amount: wallet.balance, amountLabel: "Balance" };

  const { used, available } = getCreditUsage(wallet.balance, wallet.creditLimit);

  return {
    amount: used,
    amountLabel: "Used credit",
    note:
      available === null
        ? undefined
        : available >= 0
          ? `${formatCurrency(available)} left`
          : `${formatCurrency(-available)} over limit`,
  };
}
