import { useRouter } from "expo-router";
import { BudgetsView } from "@/features/budgets/components/budgets-view";

export default function BudgetsScreen() {
  const router = useRouter();

  return (
    <BudgetsView
      onBack={() => router.back()}
      onSelect={(categoryId) =>
        router.push({ pathname: "/budgets/[categoryId]", params: { categoryId } })
      }
    />
  );
}
