import { useLocalSearchParams, useRouter } from "expo-router";
import { GoalDetails } from "@/features/goals/components/goal-details";

export default function GoalDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <GoalDetails
      goalId={id}
      onBack={() => router.back()}
      onEdit={() => router.push({ pathname: "/goals/edit/[id]", params: { id } })}
    />
  );
}
