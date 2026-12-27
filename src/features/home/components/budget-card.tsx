import { useId } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Button } from "@/components/ui/button";
import { StackedBar } from "@/components/ui/chart";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useBudgetPeriodStore } from "@/features/budgets/budget-period-store";
import { getBudgetStatus } from "@/features/budgets/components/budget-category-card";
import { BudgetRing } from "@/features/budgets/components/budget-ring";
import { BUDGET_PERIODS } from "@/features/budgets/data/period-options";
import { useBudgetSummary } from "@/features/budgets/hooks/use-budget-summary";
import type { PeriodBudgetItem } from "@/features/budgets/utils/budget-summary";
import { formatCurrency } from "@/lib/utils/format-currency";
import { useTheme } from "@/theme/theme-provider";

/** A line that fades out toward both ends. */
function FadeDivider() {
  const { colors } = useTheme();
  const fadeId = useId();

  return (
    <Svg width="100%" height={1}>
      <Defs>
        <LinearGradient id={fadeId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.borderStrong} stopOpacity="0" />
          <Stop offset="0.5" stopColor={colors.borderStrong} stopOpacity="1" />
          <Stop offset="1" stopColor={colors.borderStrong} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height={1} fill={`url(#${fadeId})`} />
    </Svg>
  );
}

function BudgetRow({ item, onPress }: { item: PeriodBudgetItem; onPress: () => void }) {
  const { category, budget, spent, over, period } = item;
  const periodLabel = BUDGET_PERIODS.find((option) => option.value === period)?.label;
  const status = getBudgetStatus(item);
  const amounts = `${formatCurrency(spent)} / ${formatCurrency(budget)}`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${periodLabel}, ${formatCurrency(
        spent,
      )} spent of ${formatCurrency(budget)}, ${status}`}
      className="flex-row items-center gap-3 py-1"
    >
      <BudgetRing item={item} size={40} thickness={3.5} iconSize={18} />

      <View className="flex-1">
        <Text numberOfLines={1} className="text-sm font-semibold text-text-primary">
          {category.name}
        </Text>
        <Text className="text-xs text-text-tertiary">{periodLabel}</Text>
      </View>

      <View className="items-end" style={{ maxWidth: "60%" }}>
        <Text numberOfLines={1} adjustsFontSizeToFit className="text-xs text-text-primary">
          {amounts}
        </Text>
        <Text
          numberOfLines={1}
          className={`text-xs font-medium ${over > 0 ? "text-expense" : "text-primary"}`}
        >
          {status}
        </Text>
      </View>
    </PressableScale>
  );
}

/**
 * The weekly, monthly and yearly budgets added up, over the three closest to
 * their limit.
 */
export function BudgetCard() {
  const router = useRouter();
  const { colors } = useTheme();
  const summary = useBudgetSummary();
  const setPeriod = useBudgetPeriodStore((state) => state.setPeriod);

  if (!summary) return null;

  const { totalBudget, totalSpent, shares, top } = summary;
  const openBudgets = () => router.push("/budgets");

  if (!top.length) {
    return (
      <View className="px-5">
        <PressableScale
          onPress={openBudgets}
          accessibilityRole="button"
          className="rounded-3xl bg-surface p-4"
        >
          <Text className="text-sm font-semibold text-text-primary">Set a budget</Text>
          <Text className="text-xs text-text-secondary">
            See how much you have left to spend.
          </Text>
        </PressableScale>
      </View>
    );
  }

  const left = totalBudget - totalSpent;
  const isOver = left < 0;

  return (
    <View className="px-5">
      <View className="gap-3 rounded-3xl bg-surface p-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-xs text-text-secondary">
              {isOver ? "Over budget" : "Left budget"}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className={`text-xl font-bold ${isOver ? "text-expense" : "text-text-primary"}`}
            >
              {formatCurrency(Math.abs(left))}
            </Text>
          </View>
          <Button
            title="See all"
            variant="ghost"
            size="sm"
            className="-mr-3 -mt-2"
            onPress={openBudgets}
          />
        </View>

        <StackedBar
          height={10}
          segments={shares.map(({ category, spent }) => ({
            color: category.color ?? colors.primary,
            value: spent,
          }))}
          total={Math.max(totalBudget, totalSpent)}
          accessibilityLabel={`${formatCurrency(totalSpent)} spent of ${formatCurrency(totalBudget)}`}
        />

        <View className="flex-row justify-between gap-3">
          <Text className="text-xs text-text-secondary">
            {formatCurrency(totalSpent)} spent
          </Text>
          <Text className="text-xs text-text-secondary">
            {formatCurrency(totalBudget)} budget
          </Text>
        </View>

        <FadeDivider />

        {top.map((item) => (
          <BudgetRow
            key={`${item.period}-${item.category.id}`}
            item={item}
            onPress={() => {
              // The Budgets screen opens on the tapped row's period.
              setPeriod(item.period);
              openBudgets();
            }}
          />
        ))}
      </View>
    </View>
  );
}
