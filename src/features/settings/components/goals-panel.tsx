import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LoadingState } from "@/components/ui/loading-state";
import { getGoalIcon } from "@/features/goals/data/goal-icons";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { formatCurrency } from "@/lib/utils/format-currency";
import { PanelAction, PanelNote, PanelRow } from "./panel";

type GoalsPanelProps = {
  onSelect: (id: string) => void;
  onManage: () => void;
};

/** The goals and how far each has come. */
export function GoalsPanel({ onSelect, onManage }: GoalsPanelProps) {
  const { goals, error } = useGoals();

  return (
    <View>
      {error ? (
        <PanelNote>Couldn&apos;t load your goals.</PanelNote>
      ) : !goals ? (
        <LoadingState />
      ) : !goals.length ? (
        <PanelNote>No goals yet.</PanelNote>
      ) : (
        goals.map((goal) => {
          const { icon, color } = getGoalIcon(goal.icon);
          const reached = goal.saved >= goal.targetAmount;

          return (
            <PanelRow
              key={goal.id}
              leading={
                <View
                  className="h-9 w-9 items-center justify-center rounded-full"
                  // "26" adds transparency to the hex color.
                  style={{ backgroundColor: `${color}26` }}
                >
                  <Ionicons
                    name={icon as ComponentProps<typeof Ionicons>["name"]}
                    size={18}
                    color={color}
                  />
                </View>
              }
              title={goal.name}
              subtitle={`${formatCurrency(goal.saved)} of ${formatCurrency(goal.targetAmount)}`}
              // Rounded down, so 100% only shows once it is really there.
              value={
                reached
                  ? "Reached"
                  : `${Math.floor((goal.saved / goal.targetAmount) * 100)}%`
              }
              valueClassName={reached ? "text-primary" : "text-text-secondary"}
              onPress={() => onSelect(goal.id)}
            />
          );
        })
      )}

      <PanelAction title="Manage goals" onPress={onManage} />
    </View>
  );
}
