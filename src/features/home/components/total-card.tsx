import { useId } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";

type TotalCardProps = {
  label: string;
  /** The period, for screen readers: "this month". */
  when: string;
  /** Integer centavos. */
  amount: number;
  icon: ComponentProps<typeof Ionicons>["name"];
  /** Tints the icon and the fade along the bottom. */
  color: string;
};

/** A labelled total with a soft fade of its color rising from the bottom. */
export function TotalCard({ label, when, amount, icon, color }: TotalCardProps) {
  const fadeId = useId();

  return (
    <View
      accessible
      accessibilityLabel={`${label} ${when}, ${formatCurrency(amount)}`}
      className="flex-1 justify-center gap-1 overflow-hidden rounded-3xl bg-surface p-3.5"
    >
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.35" stopColor={color} stopOpacity="0" />
              <Stop offset="1" stopColor={color} stopOpacity="0.22" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${fadeId})`} />
        </Svg>
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-sm font-medium text-text-secondary">{label}</Text>
        <Ionicons name={icon} size={16} color={color} />
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className="text-lg font-bold text-text-primary"
      >
        {formatCurrency(amount)}
      </Text>
    </View>
  );
}
