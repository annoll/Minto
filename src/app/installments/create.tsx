import { useLocalSearchParams, useRouter } from "expo-router";
import { InstallmentForm } from "@/features/installments/components/installment-form";

export default function AddInstallmentScreen() {
  const router = useRouter();
  const { walletId } = useLocalSearchParams<{ walletId?: string }>();

  return (
    <InstallmentForm
      walletId={walletId}
      onClose={() => router.back()}
      onSaved={(id) => router.replace({ pathname: "/installments/[id]", params: { id } })}
    />
  );
}
