import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { WalletBrandLogo } from "./wallet-brand-logo";

type WalletCardPreviewProps = {
  name: string;
  typeLabel: string;
  color: string;
  icon: string;
  /** When set, the brand logo is shown instead of the icon. */
  brand?: string | null;
};

/** A static look at the wallet card, so the choices show up as they are made. */
export function WalletCardPreview({
  name,
  typeLabel,
  color,
  icon,
  brand,
}: WalletCardPreviewProps) {
  const trimmed = name.trim();
  const textColor = getReadableTextColor(color);

  return (
    <View
      accessible
      accessibilityLabel={`Preview: ${trimmed || "Unnamed wallet"}, ${typeLabel}`}
      style={{
        width: 240,
        height: 150,
        borderRadius: 24,
        padding: 18,
        justifyContent: "space-between",
        backgroundColor: color,
        // A tinted shadow under the card makes it look like it is floating.
        shadowColor: color,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.4,
        shadowRadius: 18,
        elevation: 14,
      }}
    >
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
