import { useLocalSearchParams, useRouter } from "expo-router";
import { TransactionDetailsView } from "@/features/transactions/components/transaction-details";

export default function TransactionDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <TransactionDetailsView
      id={id}
      onClose={() => router.back()}
      onEdit={() => router.push({ pathname: "/transactions/edit/[id]", params: { id } })}
      onRecordRefund={() => router.push({ pathname: "/refunds/create", params: { purchaseId: id } })}
      onOpenRefund={(refundId) =>
        router.push({ pathname: "/refunds/edit/[id]", params: { id: refundId } })
      }
    />
  );
}
