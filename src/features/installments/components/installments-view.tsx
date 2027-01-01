import { useState } from "react";
import { View } from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import { usePlans } from "../hooks/use-plans";
import { buildOverview, getDueDay, getItemTotal } from "../utils/plan-summary";
import { LABEL_CLASS, Screen, StatusBadge } from "./parts";
import { PlanCard } from "./plan-card";
import { ReminderSheet } from "./reminder-sheet";

type InstallmentsViewProps = {
  onBack: () => void;
  onAdd: () => void;
  onOpenCompleted: () => void;
  onSelect: (id: string) => void;
};

/** The totals, the next payments and the plans still running. */
export function InstallmentsView({ onBack, onAdd, onOpenCompleted, onSelect }: InstallmentsViewProps) {
  const { plans, error } = usePlans();
  const [showReminders, setShowReminders] = useState(false);
  const overview = buildOverview(plans ?? []);

  return (
    <>
      <Screen
        title="Installments"
        onBack={onBack}
        actions={
          <>
            <IconButton icon="notifications" label="Reminders" onPress={() => setShowReminders(true)} />
            <IconButton icon="archive" label="Completed installments" onPress={onOpenCompleted} />
            <IconButton icon="add" label="Add installment" onPress={onAdd} />
          </>
        }
      >
        {error ? (
          <EmptyState title="Couldn't load installments" description={error} />
        ) : !plans ? (
          <LoadingState />
        ) : overview.active.length === 0 ? (
          <EmptyState
            plain
            icon="card-outline"
            title="No active installments"
            description="Add a purchase you're paying in parts."
            actionLabel="Add installment"
            onAction={onAdd}
          />
        ) : (
          <>
            <View className="gap-3 rounded-3xl bg-surface p-5">
              <View>
                <Text className={LABEL_CLASS}>Total remaining</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit className="text-3xl font-bold text-text-primary">
                  {formatCurrency(overview.remaining)}
                </Text>
                {overview.futureCharges > 0 ? (
                  <Text className="text-xs text-text-tertiary">
                    + {formatCurrency(overview.futureCharges)} interest and fees not billed yet
                  </Text>
                ) : null}
              </View>
              <View className="flex-row border-t border-border pt-3">
                <View className="flex-1">
                  <Text className={LABEL_CLASS}>Monthly payments</Text>
                  <Text className="text-lg font-bold text-text-primary">
                    {formatCurrency(overview.monthly)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className={LABEL_CLASS}>Active plans</Text>
                  <Text className="text-lg font-bold text-text-primary">{overview.active.length}</Text>
                </View>
              </View>
            </View>

            <Text className={LABEL_CLASS}>Upcoming payments</Text>
            <View className="rounded-3xl bg-surface px-4 py-1">
              {overview.upcoming.map(({ plan, item }, index) => (
                <PressableScale
                  key={item.id}
                  onPress={() => onSelect(plan.id)}
                  accessibilityRole="button"
                  className={`flex-row items-center gap-3 py-3 ${index ? "border-t border-border" : ""}`}
                >
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-sm font-semibold text-text-primary">
                      {plan.name}
                    </Text>
                    <Text className="text-xs text-text-tertiary">
                      Due {formatShortDate(getDueDay(item))} · {plan.wallet.name}
                    </Text>
                  </View>
                  {item.status === "overdue" || item.status === "partial" ? (
                    <StatusBadge status={item.status} />
                  ) : null}
                  <Text className="text-sm font-bold text-text-primary">
                    {formatCurrency(getItemTotal(item) - item.paid)}
                  </Text>
                </PressableScale>
              ))}
            </View>

            <Text className={LABEL_CLASS}>Active installments</Text>
            {overview.active.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onPress={() => onSelect(plan.id)} />
            ))}
          </>
        )}
      </Screen>
      <ReminderSheet visible={showReminders} onClose={() => setShowReminders(false)} />
    </>
  );
}
