import { useLocalSearchParams, useRouter } from "expo-router";
import { EditWalletForm } from "@/features/wallets/components/edit-wallet-form";

export default function EditWalletScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = () => router.back();

  return <EditWalletForm walletId={id} onClose={goBack} onSaved={goBack} />;
}
