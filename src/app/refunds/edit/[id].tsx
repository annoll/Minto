import { useLocalSearchParams, useRouter } from "expo-router";
import { RefundForm } from "@/features/refunds/components/refund-form";

export default function EditRefundScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return <RefundForm refundId={id} onClose={() => router.back()} />;
}
