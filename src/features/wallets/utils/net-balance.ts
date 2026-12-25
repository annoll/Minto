import type { Wallet } from "../types";

/**
 * What you have minus what you owe, in centavos. A credit wallet's balance is
 * already negative while money is owed. Archived wallets are left out.
 */
export function getNetBalance(
  wallets: readonly Pick<Wallet, "balance" | "isArchived">[],
) {
  return wallets.reduce(
    (total, wallet) => (wallet.isArchived ? total : total + wallet.balance),
    0,
  );
}
