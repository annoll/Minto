import { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../../theme/theme-provider";
import { fontSize, lineHeight } from "../../../theme/tokens";
import { WALLET_TYPE_LABELS } from "../data/wallet-types";
import type { Wallet } from "../types";
import { splitCentavos } from "../utils/format-centavos";

type WalletBalanceProps = {
  wallet: Wallet;
};

export function WalletBalance({ wallet }: WalletBalanceProps) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(false);
  const { sign, whole, cents } = splitCentavos(wallet.balance);

  return (
    <View>
      <View className="flex-row items-center gap-2">
        <Text className="text-sm font-medium text-text-secondary">Balance</Text>

        <Pressable
          onPress={() => setHidden((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
          className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary"
        >
          <Ionicons
            name={hidden ? "eye-off-outline" : "eye-outline"}
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.4}
        className="mt-2 text-text-primary"
        style={{
          fontSize: fontSize["6xl"],
          lineHeight: lineHeight["6xl"],
          fontWeight: "700",
        }}
      >
        {hidden ? (
          "₱ ••••••"
        ) : (
          <>
            {sign}₱{whole}
            <Text
              className="text-text-secondary"
              style={{ fontSize: fontSize.xl, fontWeight: "600" }}
            >
              .{cents}
            </Text>
          </>
        )}
      </Text>

      <Text
        numberOfLines={1}
        className="mt-1 text-sm text-text-secondary"
      >
        {wallet.name} · {WALLET_TYPE_LABELS[wallet.type]}
      </Text>
    </View>
  );
}
