import { View } from "react-native";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import type { BudgetItem } from "../utils/budget-overview";
import { BudgetRing } from "./budget-ring";

type BudgetCategoryCardProps = {
  item: BudgetItem;
  onPress: () => void;
};

/** "₱500 left", "₱500 over", or what to do when there is no budget. */
export function getBudgetStatus({ budget, spent, over }: BudgetItem) {
  if (budget === null) {
    return spent > 0 ? `${formatCurrency(spent)} spent` : "Set budget";
  }

  return over > 0
    ? `${formatCurrency(over)} over`
    : `${formatCurrency(budget - spent)} left`;
}

/** One category's icon inside a ring of how much of its budget is used. */
export function BudgetCategoryCard({ item, onPress }: BudgetCategoryCardProps) {
  const { category, budget, over } = item;
  const status = getBudgetStatus(item);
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
      <BudgetRing item={item} />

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
