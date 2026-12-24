import { View } from "react-native";
import { Text } from "./text";
import { CategoryIcon } from "./category-icon";

type TransactionRowProps = {
  title: string;
  category: string;
  amount: string;
  date?: string;
  /** The category's Ionicons name and color. */
  icon: string;
  color?: string;
  type: "income" | "expense";
};

export function TransactionRow({
  title,
  category,
  amount,
  date,
  icon,
  color,
  type,
}: TransactionRowProps) {
  const isIncome = type === "income";

  return (
    <View className="flex-row items-center gap-3 py-3">
      <CategoryIcon icon={icon} color={color} />

      <View className="flex-1 gap-1">
        <Text className="font-semibold text-text-primary" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-xs text-text-secondary" numberOfLines={1}>
          {category}{date ? ` · ${date}` : ""}
        </Text>
      </View>

      <Text
        className={[
          "font-semibold",
          isIncome ? "text-income" : "text-text-primary",
        ].join(" ")}
      >
        {isIncome ? "+" : "-"}{amount}
      </Text>
    </View>
  );
}
