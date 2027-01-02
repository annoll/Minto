import { useLocalSearchParams, useRouter } from "expo-router";
import { RefundForm } from "@/features/refunds/components/refund-form";

export default function CreateRefundScreen() {
  const router = useRouter();
  const { purchaseId } = useLocalSearchParams<{ purchaseId?: string }>();

  return <RefundForm purchaseId={purchaseId} onClose={() => router.back()} />;
}
