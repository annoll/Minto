import { Pressable, View } from "react-native";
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
  /** A short line under the amount, such as the credit left. */
  note?: string;
  hidden?: boolean;
  /** Adds the eye that hides and shows the amounts. */
  onToggleHidden?: () => void;
};

/**
 * What is printed on a large wallet card: logo and type on top, the amount and
 * name at the bottom. It fills its parent, which provides the size and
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
  note,
  hidden = false,
  onToggleHidden,
}: WalletCardFaceProps) {
  const trimmed = name.trim();
  const textColor = getReadableTextColor(color);

  return (
    <View style={{ flex: 1, padding: 18, justifyContent: "space-between" }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        {brand ? (
          <WalletBrandLogo brand={brand} size={40} radius={12} />
        ) : (
          <Ionicons name={getWalletIconName(icon)} size={32} color={textColor} />
        )}

        <View
          style={{
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
            backgroundColor: "rgba(255, 255, 255, 0.9)",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: "#0B100D" }}>
            {typeLabel}
          </Text>
        </View>
      </View>

      <View style={{ gap: 2 }}>
        {amount === undefined ? null : (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 12, color: textColor, opacity: 0.85 }}>
                {amountLabel}
              </Text>
              {onToggleHidden ? (
                <Pressable
                  onPress={onToggleHidden}
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? "Show amounts" : "Hide amounts"}
                >
                  <Ionicons
                    name={hidden ? "eye-off-outline" : "eye-outline"}
                    size={16}
                    color={textColor}
                  />
                </Pressable>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={{ fontSize: 30, lineHeight: 38, fontWeight: "700", color: textColor }}
            >
              {hidden ? "₱ ••••••" : formatCurrency(amount)}
            </Text>
          </>
        )}

        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: 16,
              fontWeight: "600",
              color: textColor,
              opacity: trimmed ? 1 : 0.7,
            }}
          >
            {trimmed || "Wallet name"}
          </Text>
          {note ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: textColor, opacity: 0.85 }}>
              {hidden ? "₱ •••• left" : note}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
