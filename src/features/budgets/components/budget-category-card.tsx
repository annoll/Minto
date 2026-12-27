import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { ProgressRing } from "@/components/ui/chart";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import type { BudgetItem } from "../utils/budget-overview";

type BudgetCategoryCardProps = {
  item: BudgetItem;
  onPress: () => void;
};

function getStatus({ budget, spent, over }: BudgetItem) {
  if (budget === null) {
    return spent > 0 ? `${formatCurrency(spent)} spent` : "Set budget";
  }

  return over > 0
    ? `${formatCurrency(over)} over`
    : `${formatCurrency(budget - spent)} left`;
}

/** One category's icon inside a ring of how much of its budget is used. */
export function BudgetCategoryCard({ item, onPress }: BudgetCategoryCardProps) {
  const { colors } = useTheme();
  const { category, budget, progress, over } = item;
  const color = category.color ?? colors.primary;
  const status = getStatus(item);
  // Says why this card may not match what History shows.
  const since = item.since === null ? null : `Since ${formatShortDate(item.since)}`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${status}${
        budget === null ? "" : ` of ${formatCurrency(budget)}`
      }${since ? `, ${since}` : ""}`}
      className="flex-1 items-center gap-2 rounded-3xl bg-surface px-2 py-4"
    >
      <View>
        <ProgressRing progress={progress} color={color} dashed={budget === null}>
          <Ionicons
            name={(category.icon ?? "grid") as ComponentProps<typeof Ionicons>["name"]}
            size={28}
            color={color}
          />
        </ProgressRing>

        {/* The ring keeps the category's color, so going over gets its own mark. */}
        {over > 0 ? (
          <View
            className="h-[22px] w-[22px] items-center justify-center rounded-full"
            style={{ position: "absolute", top: -2, right: -4, backgroundColor: colors.expense }}
          >
            <Ionicons name="alert" size={14} color={colors.textInverse} />
          </View>
        ) : null}
      </View>

      <View className="items-center self-stretch">
        <Text numberOfLines={1} className="text-sm font-semibold text-text-primary">
          {category.name}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={`text-xs ${over > 0 ? "text-expense" : "text-text-secondary"}`}
        >
          {status}
        </Text>
        {since ? <Text className="text-xs text-text-tertiary">{since}</Text> : null}
      </View>
    </PressableScale>
  );
}
