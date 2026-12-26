import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import { isWalletBrandKey } from "@/features/wallets/data/wallet-brands";
import type { Wallet } from "@/features/wallets/types";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { useTheme } from "@/theme/theme-provider";
import { WalletBrandLogo } from "./wallet-brand-logo";

/** A wallet card small enough to sit inside a sentence. */
export function WalletCardChip({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const color = wallet.styleColor ?? colors.primary;

  return (
    <View
      style={{
        width: 32,
        height: 22,
        borderRadius: 6,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: color,
      }}
    >
      {isWalletBrandKey(wallet.styleBrand) ? (
        <WalletBrandLogo brand={wallet.styleBrand} size={16} radius={4} />
      ) : (
        <Ionicons
          name={getWalletIconName(wallet.styleIcon)}
          size={13}
          color={getReadableTextColor(color)}
        />
      )}
    </View>
  );
}
