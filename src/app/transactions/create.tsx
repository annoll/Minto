import { useLocalSearchParams, useRouter } from "expo-router";
import { AddTransactionForm } from "@/features/transactions/components/add-transaction-form";

export default function AddScreen() {
  const router = useRouter();
  const { type, walletId } = useLocalSearchParams<{
    type?: string;
    walletId?: string;
  }>();
  const initialType = type === "income" || type === "transfer" ? type : "expense";

  return (
    <AddTransactionForm
      key={initialType}
      initialType={initialType}
      initialWalletId={walletId}
      onClose={() => router.back()}
      onAddWallet={() => router.push("/wallets/create")}
    />
  );
}
