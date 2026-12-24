import type { Wallet } from "../../wallets/types";
import { formatCurrency } from "../../../lib/utils/format-currency";
import type { EntryType } from "../types";

type CheckedWallet = Pick<Wallet, "name" | "type" | "balance" | "creditLimit">;

/**
 * What is wrong with an amount for a wallet. An `error` blocks saving: a
 * non-credit wallet can't spend more than it holds. A `warning` doesn't: a
 * card can really be charged past its limit.
 */
export function checkAmount(
  type: EntryType,
  wallet: CheckedWallet,
  amount: number,
): { error?: string; warning?: string } {
  if (type !== "expense" || amount <= 0) return {};

  if (wallet.type !== "credit") {
    return amount > wallet.balance
      ? { error: `${wallet.name} only has ${formatCurrency(wallet.balance)}.` }
      : {};
  }

  // A card's balance is negative while money is owed.
  const owed = amount - wallet.balance;

  return wallet.creditLimit != null && owed > wallet.creditLimit
    ? {
        warning: `This goes over the ${formatCurrency(wallet.creditLimit)} limit. You can still save it.`,
      }
    : {};
}
