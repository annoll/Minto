import { View } from "react-native";
import { StackedBar } from "@/components/ui/chart";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import type { Period } from "@/lib/utils/period";
import { useTheme } from "@/theme/theme-provider";
import type { BudgetOverview } from "../utils/budget-overview";

type BudgetTotalCardProps = {
  overview: BudgetOverview;
  period: Period;
};

/** All budgets together, with a bar of what each category has spent. */
export function BudgetTotalCard({ overview, period }: BudgetTotalCardProps) {
  const { colors } = useTheme();
  const { items, totalBudget, totalSpent } = overview;
  const hasBudget = totalBudget > 0;
  const left = totalBudget - totalSpent;
  const isOver = hasBudget && left < 0;

  const label = !hasBudget
    ? `Spent this ${period}`
    : isOver
      ? `Over budget this ${period}`
      : `Left this ${period}`;
  const segments = hasBudget
    ? items
        .filter((item) => item.spent > 0)
        .map((item) => ({
          color: item.category.color ?? colors.primary,
          value: item.spent,
        }))
    : [];

  return (
    <View className="gap-3 rounded-3xl bg-surface p-4">
      <View>
        <Text className="text-xs text-text-secondary">{label}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={`text-3xl font-bold ${isOver ? "text-expense" : "text-text-primary"}`}
        >
          {formatCurrency(hasBudget ? Math.abs(left) : totalSpent)}
        </Text>
      </View>

      <StackedBar
        segments={segments}
        total={Math.max(totalBudget, totalSpent)}
        accessibilityLabel={
          hasBudget
            ? `${formatCurrency(totalSpent)} spent of ${formatCurrency(totalBudget)}`
            : "No budget yet"
        }
      />

      {hasBudget ? (
        <View className="flex-row justify-between gap-3">
          <Text className="text-xs text-text-secondary">
            {formatCurrency(totalSpent)} spent
          </Text>
          <Text className="text-xs text-text-secondary">
            {formatCurrency(totalBudget)} budget
          </Text>
        </View>
      ) : (
        <Text className="text-xs text-text-secondary">
          Tap a category to set a budget.
        </Text>
      )}
    </View>
  );
}
