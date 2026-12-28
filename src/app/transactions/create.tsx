import { useLocalSearchParams, useRouter } from "expo-router";
import { AddTransactionForm } from "@/features/transactions/components/add-transaction-form";

export default function AddScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const initialType = type === "income" || type === "transfer" ? type : "expense";

  return (
    <AddTransactionForm
      key={initialType}
      initialType={initialType}
      onClose={() => router.back()}
      onAddWallet={() => router.push("/wallets/create")}
    />
  );
}
