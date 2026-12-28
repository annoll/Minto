import { useLocalSearchParams, useRouter } from "expo-router";
import { EditTransactionForm } from "@/features/transactions/components/edit-transaction-form";

export default function EditTransactionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return <EditTransactionForm id={id} onClose={() => router.back()} />;
}
