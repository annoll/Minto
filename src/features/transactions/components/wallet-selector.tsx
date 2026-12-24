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
  onOpen: () => void;
  onChange: (id: string) => void;
};

/** A button in the wallet's color that opens a sheet of wallets to pick from. */
export function WalletSelector({
  wallets,
  selected,
  title,
  onOpen,
  onChange,
}: WalletSelectorProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const color = selected ? (selected.styleColor ?? colors.primary) : colors.surface;
  const textColor = selected ? getReadableTextColor(color) : colors.textPrimary;

  return (
    <>
      <PressableScale
        onPress={() => {
          onOpen();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={
          selected
            ? `${title}: ${selected.name}, ${getWalletBalanceLabel(selected)}`
            : "Choose wallet"
        }
        className="h-[52px] flex-row items-center gap-2.5 rounded-2xl px-3"
        style={{ backgroundColor: color }}
      >
        {selected?.styleBrand ? (
          <WalletBrandLogo brand={selected.styleBrand} size={30} radius={8} />
        ) : (
          <Ionicons
            name={getWalletIconName(selected?.styleIcon)}
            size={22}
            color={textColor}
          />
        )}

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

        <Ionicons name="chevron-up" size={16} color={textColor} />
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
                  borderColor: isSelected ? colors.primary : "transparent",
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
