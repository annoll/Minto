import type { WalletType } from "../utils/wallet-validation";

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: "Cash",
  debit: "Debit",
  credit: "Credit",
  ewallet: "E-wallet",
  savings: "Savings",
};
