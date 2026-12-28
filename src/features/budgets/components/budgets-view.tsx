import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useBudgetPeriodStore } from "../budget-period-store";
import { useBudgets } from "../hooks/use-budgets";
import { BudgetCategoryCard } from "./budget-category-card";
import { BudgetTotalCard } from "./budget-total-card";

const PERIODS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
] as const;

type BudgetsViewProps = {
  onBack: () => void;
  onSelect: (categoryId: string) => void;
};

/** The total budget over a two-column grid of the expense categories. */
export function BudgetsView({ onBack, onSelect }: BudgetsViewProps) {
  const insets = useSafeAreaInsets();
  const period = useBudgetPeriodStore((state) => state.period);
  const setPeriod = useBudgetPeriodStore((state) => state.setPeriod);
  const { overview, loadedPeriod, error } = useBudgets(period);
  // A removed category counts in the total but has no card.
  const items = overview?.items.filter((item) => !item.category.isHidden) ?? [];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 20,
        gap: 12,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Budgets" onBack={onBack} />

      <SegmentedControl
        accessibilityLabel="Budget period"
        options={PERIODS}
        value={period}
        onChange={setPeriod}
      />

      {error ? (
        <EmptyState title="Couldn't load budgets" description={error} />
      ) : !overview || !loadedPeriod ? (
        <LoadingState />
      ) : (
        <>
          <BudgetTotalCard overview={overview} period={loadedPeriod} />

          {/* Rows of two, so both cards in a row are the same height. */}
          {items.map((item, index) =>
            index % 2 ? null : (
              <View key={item.category.id} className="flex-row gap-3">
                {items.slice(index, index + 2).map((entry) => (
                  <BudgetCategoryCard
                    key={entry.category.id}
                    item={entry}
                    onPress={() => onSelect(entry.category.id)}
                  />
                ))}
                {/* Keeps a lone last card at half width. */}
                {index === items.length - 1 ? <View className="flex-1" /> : null}
              </View>
            ),
          )}
        </>
      )}
    </ScrollView>
  );
}
