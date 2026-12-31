import { View } from "react-native";
import { RollingAmount } from "@/components/ui/rolling-amount";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { fontSize } from "@/theme/tokens";
import type { Wallet } from "../types";
import { getCardAmount } from "../utils/card-amount";

/** The selected card's amount, large above the cards. It rolls on a swipe. */
export function WalletBalanceHero({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const { amount, amountLabel, note, level } = getCardAmount(wallet);
  const noteColor = {
    normal: colors.textTertiary,
    warning: colors.warning,
    danger: colors.expense,
  }[level ?? "normal"];

  return (
    <View className="items-center gap-1 px-5">
      <Text className="text-sm font-medium text-text-secondary">{amountLabel}</Text>
      <RollingAmount value={amount} maxSize={fontSize["5xl"]} align="center" />
      {/* Keeps its line without a note, so the cards never move on a swipe. */}
      <Text className="text-sm" style={{ color: noteColor }}>
        {note ?? " "}
      </Text>
    </View>
  );
}
