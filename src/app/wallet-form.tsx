import { useLocalSearchParams, useRouter } from "expo-router";
import { EditWalletForm } from "@/features/wallets/components/edit-wallet-form";
import { WalletForm } from "@/features/wallets/components/wallet-form";

export default function WalletFormRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const goBack = () => router.back();

  return id ? (
    <EditWalletForm walletId={id} onClose={goBack} onSaved={goBack} />
  ) : (
    <WalletForm onClose={goBack} onSaved={goBack} />
  );
}
