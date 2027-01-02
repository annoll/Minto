import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { REFUND_STATUS_LABELS } from "../utils/refund-math";

export function RefundBadge({ status }: { status: keyof typeof REFUND_STATUS_LABELS }) {
  const { colors } = useTheme();
  const color = status === "full" ? colors.primaryText : colors.warning;

  return (
    <View className="self-start rounded-full px-2 py-0.5" style={{ backgroundColor: `${color}22` }}>
      <Text className="text-xs font-semibold" style={{ color }}>
        {REFUND_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}
