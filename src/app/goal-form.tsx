import { useLocalSearchParams, useRouter } from "expo-router";
import { GoalForm } from "@/features/goals/components/goal-form";

export default function GoalFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();

  return <GoalForm goalId={id} onClose={() => router.back()} />;
}
