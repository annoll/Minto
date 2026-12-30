import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { FadeDivider } from "@/components/ui/fade-divider";
import { PressableScale } from "@/components/ui/pressable-scale";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Text } from "@/components/ui/text";
import { getGoalIcon } from "@/features/goals/data/goal-icons";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { getGoalTotals, getTopGoals } from "@/features/goals/utils/goal-calculations";
import { formatCurrency } from "@/lib/utils/format-currency";
import { useTheme } from "@/theme/theme-provider";

const SHOWN = 2;

type Goal = NonNullable<ReturnType<typeof useGoals>["goals"]>[number];

function GoalRow({ goal, onPress }: { goal: Goal; onPress: () => void }) {
  const { colors } = useTheme();
  const { icon, color } = getGoalIcon(goal.icon);
  // Rounded down, so 100% only shows once it is really there.
  const percent = Math.floor((goal.saved / goal.targetAmount) * 100);
  const status = goal.saved >= goal.targetAmount ? "Reached" : `${percent}%`;
  const amounts = `${formatCurrency(goal.saved)} / ${formatCurrency(goal.targetAmount)}`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${goal.name}, ${formatCurrency(goal.saved)} saved of ${formatCurrency(goal.targetAmount)}, ${status}`}
      className="flex-row items-center gap-3 py-1"
    >
      <CategoryIcon icon={icon} color={color} size="sm" />

      <View className="flex-1 gap-1.5">
        <View className="flex-row items-center justify-between gap-3">
          <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-text-primary">
            {goal.name}
          </Text>
          <Text className="text-xs font-medium text-primary-text">{status}</Text>
        </View>
        <ProgressBar
          progress={percent}
          color={color}
          trackColor={colors.surfaceSecondary}
          height={6}
          accessibilityLabel={`${goal.name} progress`}
        />
        <Text numberOfLines={1} className="text-xs text-text-tertiary">
          {amounts}
        </Text>
      </View>
    </PressableScale>
  );
}

/** What is saved in all goals, over the two closest to their target. */
export function GoalsSection() {
  const router = useRouter();
  const { goals, error } = useGoals();

  // Nothing without a goal, or with numbers that might be wrong.
  if (!goals?.length || error) return null;

  return (
    <View className="px-5">
      <View className="gap-3 rounded-3xl bg-surface p-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-xs text-text-secondary">Saved in goals</Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className="text-xl font-bold text-text-primary"
            >
              {formatCurrency(getGoalTotals(goals).saved)}
            </Text>
          </View>
          <Button
            title="See all"
            variant="ghost"
            size="sm"
            className="-mr-3 -mt-2"
            onPress={() => router.push("/goals")}
          />
        </View>

        <FadeDivider />

        {getTopGoals(goals, SHOWN).map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            onPress={() => router.push({ pathname: "/goals/[id]", params: { id: goal.id } })}
          />
        ))}
      </View>
    </View>
  );
}
