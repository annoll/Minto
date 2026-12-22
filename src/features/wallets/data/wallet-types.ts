import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { WalletType } from "../utils/wallet-validation";

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: "Cash",
  debit: "Debit",
  credit: "Credit",
  ewallet: "E-wallet",
  savings: "Savings",
};

type IconName = ComponentProps<typeof Ionicons>["name"];

export const WALLET_TYPE_ICONS: Record<WalletType, IconName> = {
  cash: "cash-outline",
  debit: "business-outline",
  credit: "card-outline",
  ewallet: "phone-portrait-outline",
  savings: "shield-checkmark-outline",
};
