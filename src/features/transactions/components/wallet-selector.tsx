import { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale, Text } from "@/components/ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { MiniWalletCard } from "@/features/wallets/components/mini-wallet-card";
import { WalletBrandLogo } from "@/features/wallets/components/wallet-brand-logo";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import type { Wallet } from "@/features/wallets/types";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { getWalletBalanceLabel } from "@/features/wallets/utils/wallet-balance-label";
import { useTheme } from "@/theme/theme-provider";

type WalletSelectorProps = {
  wallets: Wallet[];
  selected?: Wallet;
  /** Heading of the list, such as "Pay from". */
  title: string;
  onChange: (id: string) => void;
  /** "card" is taller, with the balance on its own line, for narrow spaces. */
  variant?: "row" | "card";
};

/** A button in the wallet's color that opens a sheet of wallets to pick from. */
export function WalletSelector({
  wallets,
  selected,
  title,
  onChange,
  variant = "row",
}: WalletSelectorProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const color = selected ? (selected.styleColor ?? colors.primary) : colors.surface;
  const textColor = selected ? getReadableTextColor(color) : colors.textPrimary;
  const iconSize = variant === "card" ? 24 : 30;
  const icon = selected?.styleBrand ? (
    <WalletBrandLogo brand={selected.styleBrand} size={iconSize} radius={8} />
  ) : (
    <Ionicons
      name={getWalletIconName(selected?.styleIcon)}
      size={22}
      color={textColor}
    />
  );
  const chevron = <Ionicons name="chevron-up" size={16} color={textColor} />;

  return (
    <>
      <PressableScale
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={
          selected
            ? `${title}: ${selected.name}, ${getWalletBalanceLabel(selected)}`
            : `${title}: choose wallet`
        }
        className={
          variant === "card"
            ? "h-[72px] justify-center gap-1 rounded-2xl px-3"
            : "h-[52px] flex-row items-center gap-2.5 rounded-2xl px-3"
        }
        style={{ backgroundColor: color }}
      >
        {variant === "card" ? (
          <>
            <View className="flex-row items-center gap-2">
              {icon}
              <Text
                numberOfLines={1}
                className="flex-1 text-sm font-semibold"
                style={{ color: textColor }}
              >
                {selected?.name ?? "Choose"}
              </Text>
              {chevron}
            </View>
            <Text numberOfLines={1} className="text-xs" style={{ color: textColor }}>
              {selected ? getWalletBalanceLabel(selected) : "Tap to pick"}
            </Text>
          </>
        ) : (
          <>
            {icon}
            <View className="flex-1">
              <Text numberOfLines={1} className="text-sm font-semibold" style={{ color: textColor }}>
                {selected?.name ?? "Choose wallet"}
              </Text>
              {selected ? (
                <Text numberOfLines={1} className="text-xs" style={{ color: textColor }}>
                  {getWalletBalanceLabel(selected)}
                </Text>
              ) : null}
            </View>
            {chevron}
          </>
        )}
      </PressableScale>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <Text className="mb-3 text-lg font-bold text-text-primary">{title}</Text>

        <View className="flex-row flex-wrap gap-2">
          {wallets.map((wallet) => {
            const isSelected = wallet.id === selected?.id;

            return (
              <PressableScale
                key={wallet.id}
                onPress={() => {
                  onChange(wallet.id);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityLabel={`${wallet.name}, ${getWalletBalanceLabel(wallet)}`}
                accessibilityState={{ selected: isSelected }}
                style={{
                  padding: 2,
                  borderWidth: 2,
                  borderRadius: 18,
                  borderColor: isSelected ? colors.primaryText : "transparent",
                }}
              >
                <MiniWalletCard wallet={wallet} />
              </PressableScale>
            );
          })}
        </View>
      </BottomSheet>
    </>
  );
}
