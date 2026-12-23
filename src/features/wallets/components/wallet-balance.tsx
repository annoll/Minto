import { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { ProgressBar } from "../../../components/ui";
import { useTheme } from "../../../theme/theme-provider";
import { fontSize, lineHeight } from "../../../theme/tokens";
import { WALLET_TYPE_LABELS } from "../data/wallet-types";
import type { Wallet } from "../types";
import { getCreditUsage, type CreditUsageLevel } from "../utils/credit-usage";
import { formatCurrency, splitCentavos } from "../../../lib/utils";
import { WalletQuickActions } from "./wallet-quick-actions";

type WalletBalanceProps = {
  wallet: Wallet;
  /** Every wallet, for actions that involve a second one. */
  wallets: Wallet[];
  /** Runs after an action changes wallet balances. */
  onChanged: () => void;
};

export function WalletBalance({ wallet, wallets, onChanged }: WalletBalanceProps) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(false);
  const isCredit = wallet.type === "credit";
  const usage = isCredit ? getCreditUsage(wallet.balance, wallet.creditLimit) : null;
  // A credit wallet shows what is used, not the signed balance.
  const { sign, whole, cents } = splitCentavos(usage ? usage.used : wallet.balance);

  const levelColors: Record<CreditUsageLevel, string> = {
    normal: colors.primary,
    warning: colors.warning,
    danger: colors.expense,
  };

  return (
    <View>
      <View className="flex-row items-center gap-2">
        <Text className="text-sm font-medium text-text-secondary">
          {isCredit ? "Used credit" : "Balance"}
        </Text>

        <Pressable
          onPress={() => setHidden((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show amount" : "Hide amount"}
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

      {usage && usage.percent !== null && usage.available !== null && usage.limit !== null ? (
        <View className="mt-3 gap-1.5">
          <ProgressBar
            progress={usage.percent}
            color={levelColors[usage.level]}
            trackColor={colors.border}
            height={6}
            accessibilityLabel={`Credit used, ${formatCurrency(usage.used)} of ${formatCurrency(usage.limit)}`}
          />

          <Text numberOfLines={1} className="text-xs text-text-secondary">
            {hidden
              ? "₱ •••• left"
              : usage.available >= 0
                ? `${formatCurrency(usage.available)} left`
                : `${formatCurrency(-usage.available)} over limit`}
          </Text>
        </View>
      ) : null}

      <Text
        numberOfLines={1}
        className="mt-2 text-sm text-text-secondary"
      >
        {wallet.name} · {WALLET_TYPE_LABELS[wallet.type]}
      </Text>

      {/* An archived wallet has to be restored before it can be used. */}
      {wallet.isArchived ? null : <WalletQuickActions wallet={wallet} wallets={wallets} onChanged={onChanged} />}
    </View>
  );
}
