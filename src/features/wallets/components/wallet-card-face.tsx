import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils";
import { getWalletIconName } from "../data/wallet-appearance";
import type { CreditUsageLevel } from "../utils/credit-usage";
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
  /** Share of the credit limit used, from 0 to 100. Draws a bar. */
  progress?: number;
  level?: CreditUsageLevel;
  hidden?: boolean;
  /** Adds the eye that hides and shows the amounts. */
  onToggleHidden?: () => void;
};

/**
 * What is printed on a large wallet card: logo, name and type on top, the
 * amount at the bottom. It fills its parent, which provides the size and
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
  progress,
  level = "normal",
  hidden = false,
  onToggleHidden,
}: WalletCardFaceProps) {
  const trimmed = name.trim();
  const textColor = getReadableTextColor(color);

  // Near or past the limit the bar changes color, on a track that shows it.
  const barColor = { normal: textColor, warning: "#FFC25C", danger: "#FF8A8A" }[level];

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
            fontSize: 15,
            fontWeight: "600",
            color: textColor,
            opacity: trimmed ? 1 : 0.7,
          }}
        >
          {trimmed || "Wallet name"}
        </Text>

        <View
          style={{
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 2,
            backgroundColor: "rgba(255, 255, 255, 0.9)",
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "600", color: "#0B100D" }}>
            {typeLabel}
          </Text>
        </View>
      </View>

      {amount === undefined ? null : (
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 11, color: textColor, opacity: 0.85 }}>{amountLabel}</Text>
            {onToggleHidden ? (
              <Pressable
                onPress={onToggleHidden}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel={hidden ? "Show amounts" : "Hide amounts"}
              >
                <Ionicons
                  name={hidden ? "eye-off-outline" : "eye-outline"}
                  size={14}
                  color={textColor}
                />
              </Pressable>
            ) : null}
          </View>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={{ fontSize: 24, lineHeight: 30, fontWeight: "700", color: textColor }}
          >
            {hidden ? "₱ ••••••" : formatCurrency(amount)}
          </Text>

          {progress === undefined ? null : (
            <View
              style={{
                height: 5,
                marginTop: 4,
                borderRadius: 3,
                overflow: "hidden",
                backgroundColor: "rgba(127, 127, 127, 0.45)",
              }}
            >
              <View
                style={{ width: `${progress}%`, height: "100%", backgroundColor: barColor }}
              />
            </View>
          )}

          {note ? (
            <Text numberOfLines={1} style={{ fontSize: 11, color: textColor, opacity: 0.85 }}>
              {hidden ? "₱ •••• left" : note}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}
