import { useRouter } from "expo-router";
import { GoalForm } from "@/features/goals/components/goal-form";

export default function CreateGoalScreen() {
  const router = useRouter();

  return <GoalForm onClose={() => router.back()} />;
}
