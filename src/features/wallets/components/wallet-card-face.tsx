import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils";
import { getWalletIconName } from "../data/wallet-appearance";
import { getReadableTextColor } from "../utils/readable-text-color";
import { WalletBrandLogo } from "./wallet-brand-logo";

type WalletCardFaceProps = {
  name: string;
  typeLabel: string;
  color: string;
  icon?: string | null;
  /** When set, the brand logo is shown instead of the icon. */
  brand?: string | null;
  /** Centavos. Left out, such as in the form's preview, no amount is shown. */
  amount?: number;
  amountLabel?: string;
  /** Fades the amount, while a card turns into the one on the details. */
  amountStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
};

/**
 * What is printed on a large wallet card: logo, name and type on top, and on
 * the details the amount at the bottom. It fills its parent, which provides the size and
 * background.
 */
export function WalletCardFace({
  name,
  typeLabel,
  color,
  icon,
  brand,
  amount,
  amountLabel,
  amountStyle,
}: WalletCardFaceProps) {
  const trimmed = name.trim();
  const textColor = getReadableTextColor(color);

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        {brand ? (
          <WalletBrandLogo brand={brand} size={32} radius={10} />
        ) : (
          <Ionicons name={getWalletIconName(icon)} size={26} color={textColor} />
        )}

        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            color: textColor,
            opacity: trimmed ? 1 : 0.7,
          }}
        >
          {trimmed || "Wallet name"}
        </Text>

        <View
          style={{
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 3,
            backgroundColor: "rgba(255, 255, 255, 0.9)",
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              letterSpacing: 0.6,
              textTransform: "uppercase",
              color: "#0B100D",
            }}
          >
            {typeLabel}
          </Text>
        </View>
      </View>

      {amount === undefined ? null : (
        <Animated.View style={[{ gap: 2 }, amountStyle]}>
          <Text style={{ fontSize: 11, color: textColor, opacity: 0.85 }}>{amountLabel}</Text>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={{ fontSize: 24, lineHeight: 30, fontWeight: "700", color: textColor }}
          >
            {formatCurrency(amount)}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
