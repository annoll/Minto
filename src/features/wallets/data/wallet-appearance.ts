import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

export type WalletIconName = ComponentProps<typeof Ionicons>["name"];

export type WalletColorOption = {
  value: string;
  label: string;
};

export type WalletIconOption = {
  value: WalletIconName;
  label: string;
};

/**
 * Every color keeps white text at 4.5:1 contrast or better, so the
 * name on the card stays readable.
 */
export const WALLET_COLORS: readonly WalletColorOption[] = [
  { value: "#128457", label: "Green" },
  { value: "#0F766E", label: "Teal" },
  { value: "#2563EB", label: "Blue" },
  { value: "#4F46E5", label: "Indigo" },
  { value: "#7C3AED", label: "Purple" },
  { value: "#BE185D", label: "Pink" },
  { value: "#C2410C", label: "Orange" },
  { value: "#475569", label: "Slate" },
];

export const WALLET_ICONS: readonly WalletIconOption[] = [
  { value: "wallet-outline", label: "Wallet" },
  { value: "cash-outline", label: "Cash" },
  { value: "card-outline", label: "Card" },
  { value: "phone-portrait-outline", label: "Phone" },
  { value: "business-outline", label: "Bank" },
  { value: "shield-checkmark-outline", label: "Savings" },
  { value: "home-outline", label: "Home" },
  { value: "briefcase-outline", label: "Work" },
];

export const DEFAULT_WALLET_COLOR = WALLET_COLORS[0].value;
export const DEFAULT_WALLET_ICON = WALLET_ICONS[0].value;

/** Falls back to the default icon for wallets with no (or an unknown) icon. */
export function getWalletIconName(value: string | null | undefined): WalletIconName {
  const match = WALLET_ICONS.find((icon) => icon.value === value);

  return match ? match.value : DEFAULT_WALLET_ICON;
}
