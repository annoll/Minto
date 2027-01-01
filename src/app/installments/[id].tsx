import { useLocalSearchParams, useRouter } from "expo-router";
import { PlanDetailsView } from "@/features/installments/components/plan-details";

export default function InstallmentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <PlanDetailsView
      planId={id}
      onBack={() => router.back()}
      onEdit={() => router.push({ pathname: "/installments/edit/[id]", params: { id } })}
    />
  );
}
