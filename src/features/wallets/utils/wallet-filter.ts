import { WALLET_TYPE_LABELS } from "../data/wallet-types";
import type { Wallet } from "../types";

/** The order the filter chips are shown in. */
const TYPE_FILTERS = ["cash", "debit", "credit", "ewallet", "savings"] as const;

export type WalletFilter = "all" | (typeof TYPE_FILTERS)[number] | "archived";

export type WalletFilterOption = { value: WalletFilter; label: string };

/** "Archived" is only offered while there is something in it. */
export function getWalletFilterOptions(hasArchived: boolean): WalletFilterOption[] {
  const options: WalletFilterOption[] = [
    { value: "all", label: "All" },
    ...TYPE_FILTERS.map((type) => ({ value: type, label: WALLET_TYPE_LABELS[type] })),
  ];

  if (hasArchived) {
    options.push({ value: "archived", label: "Archived" });
  }

  return options;
}

/** Every filter except "archived" leaves archived wallets out. */
export function filterWallets<T extends Pick<Wallet, "type" | "isArchived">>(
  wallets: readonly T[],
  filter: WalletFilter,
): T[] {
  return wallets.filter((wallet) => {
    if (filter === "archived") return wallet.isArchived;
    if (wallet.isArchived) return false;

    return filter === "all" || wallet.type === filter;
  });
}
