import { useLocalSearchParams, useRouter } from "expo-router";
import { EditPlanForm } from "@/features/installments/components/edit-plan-form";

export default function EditInstallmentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return <EditPlanForm planId={id} onClose={() => router.back()} />;
}
