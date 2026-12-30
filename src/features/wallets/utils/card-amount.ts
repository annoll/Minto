import { formatCurrency } from "../../../lib/utils";
import type { Wallet } from "../types";
import { getCreditUsage } from "./credit-usage";

/** What a wallet's card says about its money. */
export function getCardAmount(wallet: Wallet) {
  // A credit wallet shows what is used, not the signed balance.
  if (wallet.type !== "credit") return { amount: wallet.balance, amountLabel: "Balance" };

  const { used, available, percent, level } = getCreditUsage(wallet.balance, wallet.creditLimit);

  return {
    amount: used,
    amountLabel: "Used credit",
    // Left out without a limit, as there is nothing to fill.
    progress: percent ?? undefined,
    level,
    note:
      available === null
        ? undefined
        : available >= 0
          ? `${formatCurrency(available)} left`
          : `${formatCurrency(-available)} over limit`,
  };
}
