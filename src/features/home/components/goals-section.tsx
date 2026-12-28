import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/chart";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { getGoalIcon } from "@/features/goals/data/goal-icons";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { getTopGoals } from "@/features/goals/utils/goal-calculations";
import { formatCurrency } from "@/lib/utils/format-currency";

const SHOWN = 2;

type Goal = NonNullable<ReturnType<typeof useGoals>["goals"]>[number];

function GoalRow({ goal, onPress }: { goal: Goal; onPress: () => void }) {
  const { icon, color } = getGoalIcon(goal.icon);
  // Rounded down, so 100% only shows once it is really there.
  const percent = Math.floor((goal.saved / goal.targetAmount) * 100);
  const status = goal.saved >= goal.targetAmount ? "Reached" : `${percent}%`;
  const amounts = `${formatCurrency(goal.saved)} of ${formatCurrency(goal.targetAmount)}`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${goal.name}, ${amounts}, ${status}`}
      className="flex-row items-center gap-3 py-1.5"
    >
      <ProgressRing progress={goal.saved / goal.targetAmount} color={color} size={40} thickness={3.5}>
        <Ionicons name={icon as ComponentProps<typeof Ionicons>["name"]} size={18} color={color} />
      </ProgressRing>

      <View className="flex-1">
        <Text numberOfLines={1} className="text-sm font-semibold text-text-primary">
          {goal.name}
        </Text>
        <Text numberOfLines={1} className="text-xs text-text-tertiary">
          {amounts}
        </Text>
      </View>

      <Text className="text-xs font-medium text-primary">{status}</Text>
    </PressableScale>
  );
}

/** The two goals closest to their target, or a way to set the first one. */
export function GoalsSection() {
  const router = useRouter();
  const { goals, error } = useGoals();

  // Better to show nothing than something wrong.
  if (!goals || error) return null;

  return (
    <View className="px-5">
      <View className="-mr-3 flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-lg font-bold text-text-primary">
          Goals
        </Text>
        <Button
          title={goals.length ? "See all" : "Set a goal"}
          variant="ghost"
          size="sm"
          onPress={() => router.push("/goals")}
        />
      </View>

      {goals.length ? (
        getTopGoals(goals, SHOWN).map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            onPress={() => router.push({ pathname: "/goal-details", params: { id: goal.id } })}
          />
        ))
      ) : (
        <Text className="text-xs text-text-secondary">Save up for something you want.</Text>
      )}
    </View>
  );
}
