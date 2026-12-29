import { View } from "react-native";
import { LoadingState } from "@/components/ui/loading-state";
import { useBudgetPeriodStore } from "@/features/budgets/budget-period-store";
import { getBudgetStatus } from "@/features/budgets/components/budget-category-card";
import { BudgetRing } from "@/features/budgets/components/budget-ring";
import { BUDGET_PERIODS } from "@/features/budgets/data/period-options";
import { useBudgetSummary } from "@/features/budgets/hooks/use-budget-summary";
import { formatCurrency } from "@/lib/utils/format-currency";
import { PanelAction, PanelNote, PanelRow } from "./panel";

type BudgetsPanelProps = {
  onSelect: (categoryId: string) => void;
  onManage: () => void;
};

/** Every weekly, monthly and yearly budget, the closest to its limit first. */
export function BudgetsPanel({ onSelect, onManage }: BudgetsPanelProps) {
  const summary = useBudgetSummary(Infinity);
  const setPeriod = useBudgetPeriodStore((state) => state.setPeriod);

  return (
    <View>
      {summary === undefined ? (
        <LoadingState />
      ) : summary === null ? (
        <PanelNote>Couldn&apos;t load your budgets.</PanelNote>
      ) : !summary.top.length ? (
        <PanelNote>No budgets yet.</PanelNote>
      ) : (
        summary.top.map((item) => (
          <PanelRow
            key={`${item.period}-${item.category.id}`}
            leading={<BudgetRing item={item} size={36} thickness={3} iconSize={16} />}
            title={item.category.name}
            subtitle={`${BUDGET_PERIODS.find((option) => option.value === item.period)?.label} · ${formatCurrency(item.budget)}`}
            value={getBudgetStatus(item)}
            valueClassName={item.over > 0 ? "text-expense" : "text-primary"}
            onPress={() => {
              // The budget form edits the chosen period.
              setPeriod(item.period);
              onSelect(item.category.id);
            }}
          />
        ))
      )}

      <PanelAction title="Manage budgets" onPress={onManage} />
    </View>
  );
}
