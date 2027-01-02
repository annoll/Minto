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
  /** A short label beside the title, such as "Refunded". */
  tag?: string;
};

export function TransactionRow({
  title,
  subtitle,
  amount,
  icon,
  color,
  highlight = false,
  tag,
}: TransactionRowProps) {
  return (
    <View accessible className="flex-row items-center gap-3 py-2.5">
      <CategoryIcon icon={icon} color={color} />

      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Text className="shrink font-semibold text-text-primary" numberOfLines={1}>
            {title}
          </Text>
          {tag ? (
            <View className="rounded-full bg-primary-subtle px-2 py-0.5">
              <Text className="text-[10px] font-semibold text-primary-text">{tag}</Text>
            </View>
          ) : null}
        </View>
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
