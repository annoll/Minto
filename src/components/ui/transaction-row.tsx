import { View } from "react-native";
import { Text } from "./text";
import { CategoryIcon } from "./category-icon";

type TransactionRowProps = {
  title: string;
  subtitle: string;
  /** Formatted, with its sign. */
  amount: string;
  /** An Ionicons name and a six-digit hex color. */
  icon: string;
  color?: string;
  /** Shows the amount in the income color. */
  highlight?: boolean;
};

export function TransactionRow({
  title,
  subtitle,
  amount,
  icon,
  color,
  highlight = false,
}: TransactionRowProps) {
  return (
    <View accessible className="flex-row items-center gap-3 py-2.5">
      <CategoryIcon icon={icon} color={color} />

      <View className="flex-1 gap-0.5">
        <Text className="font-semibold text-text-primary" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-xs text-text-secondary" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <Text
        className={["font-semibold", highlight ? "text-income" : "text-text-primary"].join(" ")}
      >
        {amount}
      </Text>
    </View>
  );
}
