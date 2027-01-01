import { View } from "react-native";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import type { PlanView } from "../services/plan-queries";
import { getDueDay } from "../utils/plan-summary";
import { ProgressSegments, StatusBadge } from "./parts";

const STATE_LABELS = { active: "", completed: "Completed", settled: "Settled early", cancelled: "Cancelled" };

/** One plan in a list: what is left, how far along it is and what is next. */
export function PlanCard({ plan, onPress }: { plan: PlanView; onPress: () => void }) {
  const { summary } = plan;
  const next = summary.next;
  const overdue = plan.items.some((item) => item.status === "overdue") && summary.state === "active";
  const note = next
    ? `Next ${formatShortDate(getDueDay(next))} · ${summary.paidCount} of ${plan.items.length} paid`
    : `${STATE_LABELS[summary.state]} · ${summary.paidCount} of ${plan.items.length} paid`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${plan.name}, ${plan.wallet.name}, ${formatCurrency(summary.remaining)} remaining${overdue ? ", overdue" : ""}`}
      className="gap-3 rounded-3xl bg-surface p-4"
    >
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Text numberOfLines={1} className="text-base font-semibold text-text-primary">
            {plan.name}
          </Text>
          <Text numberOfLines={1} className="text-xs text-text-tertiary">
            {plan.wallet.name}
          </Text>
        </View>
        <View className="items-end gap-1">
          <Text className="text-base font-bold text-text-primary">
            {formatCurrency(summary.state === "active" ? summary.remaining : summary.paid)}
          </Text>
          {overdue ? (
            <StatusBadge status="overdue" />
          ) : (
            <Text className="text-xs text-text-tertiary">
              {summary.state === "active" ? "left" : "paid"}
            </Text>
          )}
        </View>
      </View>

      <ProgressSegments items={plan.items} />
      <Text className="text-xs text-text-secondary">{note}</Text>
    </PressableScale>
  );
}
