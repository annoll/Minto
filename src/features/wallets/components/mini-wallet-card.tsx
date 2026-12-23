import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import type { Wallet } from "@/features/wallets/types";
import { getCreditUsage } from "@/features/wallets/utils/credit-usage";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { formatCurrency } from "@/lib/utils";
import { useTheme } from "@/theme/theme-provider";
import { WalletBrandLogo } from "./wallet-brand-logo";

export const MINI_CARD_WIDTH = 112;
export const MINI_CARD_HEIGHT = 64;

/** A small wallet card with its balance, used when moving money. */
export function MiniWalletCard({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const color = wallet.styleColor ?? colors.primary;
  const textColor = getReadableTextColor(color);

  return (
    <View
      style={{
        width: MINI_CARD_WIDTH,
        height: MINI_CARD_HEIGHT,
        padding: 8,
        borderRadius: 14,
        justifyContent: "space-between",
        backgroundColor: color,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {wallet.styleBrand ? (
          <WalletBrandLogo brand={wallet.styleBrand} size={18} radius={5} />
        ) : (
          <Ionicons name={getWalletIconName(wallet.styleIcon)} size={16} color={textColor} />
        )}

        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: 12, fontWeight: "600", color: textColor }}
        >
          {wallet.name}
        </Text>
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ fontSize: 12, color: textColor, opacity: 0.9 }}
      >
        {wallet.type === "credit"
          ? `Owed ${formatCurrency(getCreditUsage(wallet.balance, wallet.creditLimit).used)}`
          : formatCurrency(wallet.balance)}
      </Text>
    </View>
  );
}
