import { useRouter } from "expo-router";
import { GoalsView } from "@/features/goals/components/goals-view";

export default function GoalsScreen() {
  const router = useRouter();

  return (
    <GoalsView
      onBack={() => router.back()}
      onAdd={() => router.push("/goal-form")}
      onSelect={(id) => router.push({ pathname: "/goal-details", params: { id } })}
    />
  );
}
