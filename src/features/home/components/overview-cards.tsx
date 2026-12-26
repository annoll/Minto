import { useState } from "react";
import { View } from "react-native";
import { DonutChart } from "@/components/ui/chart";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import { formatCurrency } from "@/lib/utils/format-currency";
import { getPeriodStart, type Period } from "@/lib/utils/period";
import { useTheme } from "@/theme/theme-provider";
import { getOverview } from "../utils/overview";
import { TotalCard } from "./total-card";

const PERIODS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
] as const;

/**
 * This week, month or year at a glance: expense and income stacked on the left,
 * the top spending categories and their donut on the right.
 */
export function OverviewCards() {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<Period>("month");
  // Loads the longest reach once, so switching periods is instant. In early
  // January the week starts before the year does.
  const since = Math.min(getPeriodStart("week"), getPeriodStart("year"));
  const { transactions, isLoading, error } = useTransactions({ since });

  // Zeros would look like real totals.
  if (isLoading || error) return null;

  const { expense, income, top, rest } = getOverview(transactions, period);
  const when = `this ${period}`;
  const slices = top.map((category) => ({
    name: category.name,
    value: category.total,
    color: category.color ?? colors.primary,
  }));

  if (rest > 0) {
    slices.push({
      // "Other" is also a category, which would read as the same thing.
      name: top.some((category) => category.name === "Other") ? "The rest" : "Others",
      value: rest,
      color: colors.borderStrong,
    });
  }

  const label = slices.length
    ? `Spending by category ${when}: ${slices
        .map((slice) => `${slice.name} ${formatCurrency(slice.value)}`)
        .join(", ")}`
    : `No expenses ${when}`;

  return (
    <View className="gap-2 px-5">
      {/* A set width, so the three segments stay equal and compact. */}
      <View className="self-end" style={{ width: 204 }}>
        <SegmentedControl
          size="sm"
          accessibilityLabel="Period of the cards"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1 gap-3">
          <TotalCard label="Expense" when={when} amount={expense} icon="arrow-up" color={colors.expense} />
          <TotalCard label="Income" when={when} amount={income} icon="arrow-down" color={colors.income} />
        </View>

        <View
          className="flex-row items-center gap-2 rounded-3xl bg-surface p-3"
          style={{ flex: 1.15 }}
        >
          <View className="flex-1 gap-2">
            {slices.length ? (
              slices.map((slice) => (
                <View
                  key={slice.name}
                  className="flex-row items-center gap-1.5"
                  // The donut's label already reads these out.
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                >
                  <View
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <Text numberOfLines={1} className="flex-1 text-xs text-text-primary">
                    {slice.name}
                  </Text>
                </View>
              ))
            ) : (
              <Text className="text-xs text-text-secondary">No expenses yet</Text>
            )}
          </View>

          <DonutChart segments={slices} size={68} thickness={11} accessibilityLabel={label} />
        </View>
      </View>
    </View>
  );
}
