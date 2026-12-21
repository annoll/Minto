import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";

type WalletCardPreviewProps = {
  name: string;
  typeLabel: string;
  color: string;
  icon: string;
};

/** A static look at the wallet card, so the choices show up as they are made. */
export function WalletCardPreview({
  name,
  typeLabel,
  color,
  icon,
}: WalletCardPreviewProps) {
  const trimmed = name.trim();

  return (
    <View
      accessible
      accessibilityLabel={`Preview: ${trimmed || "Unnamed wallet"}, ${typeLabel}`}
      style={{
        width: 168,
        height: 104,
        borderRadius: 20,
        padding: 14,
        justifyContent: "space-between",
        backgroundColor: color,
      }}
    >
      <Ionicons name={getWalletIconName(icon)} size={24} color="#FFFFFF" />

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
            fontSize: 15,
            fontWeight: "600",
            color: "#FFFFFF",
            opacity: trimmed ? 1 : 0.7,
          }}
        >
          {trimmed || "Wallet name"}
        </Text>

        <Text
          numberOfLines={1}
          style={{ marginLeft: 8, fontSize: 11, color: "#FFFFFF", opacity: 0.85 }}
        >
          {typeLabel}
        </Text>
      </View>
    </View>
  );
}
