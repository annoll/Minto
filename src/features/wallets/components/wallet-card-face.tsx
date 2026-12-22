import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { WalletBrandLogo } from "./wallet-brand-logo";

type WalletCardFaceProps = {
  name: string;
  typeLabel: string;
  color: string;
  icon?: string | null;
  /** When set, the brand logo is shown instead of the icon. */
  brand?: string | null;
};

/**
 * What is printed on the large wallet card: logo or icon on top, name and
 * type at the bottom. It fills its parent, which provides the size and color.
 */
export function WalletCardFace({ name, typeLabel, color, icon, brand }: WalletCardFaceProps) {
  const trimmed = name.trim();
  const textColor = getReadableTextColor(color);

  return (
    <View style={{ flex: 1, padding: 18, justifyContent: "space-between" }}>
      {brand ? (
        <WalletBrandLogo brand={brand} size={44} radius={12} />
      ) : (
        <Ionicons name={getWalletIconName(icon)} size={32} color={textColor} />
      )}

      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 1,
            fontSize: 20,
            fontWeight: "600",
            color: textColor,
            opacity: trimmed ? 1 : 0.7,
          }}
        >
          {trimmed || "Wallet name"}
        </Text>

        <Text
          numberOfLines={1}
          style={{ marginLeft: 8, fontSize: 13, color: textColor, opacity: 0.85 }}
        >
          {typeLabel}
        </Text>
      </View>
    </View>
  );
}
