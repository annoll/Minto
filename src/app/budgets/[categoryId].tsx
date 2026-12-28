import { useLocalSearchParams, useRouter } from "expo-router";
import { BudgetForm } from "@/features/budgets/components/budget-form";

export default function BudgetFormScreen() {
  const router = useRouter();
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();

  return <BudgetForm categoryId={categoryId} onClose={() => router.back()} />;
}
