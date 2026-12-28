import { useRouter } from "expo-router";
import { GoalsView } from "@/features/goals/components/goals-view";

export default function GoalsScreen() {
  const router = useRouter();

  return (
    <GoalsView
      onBack={() => router.back()}
      onAdd={() => router.push("/goals/create")}
      onSelect={(id) => router.push({ pathname: "/goals/[id]", params: { id } })}
    />
  );
}
