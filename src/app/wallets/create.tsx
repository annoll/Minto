import { useRouter } from "expo-router";
import { WalletForm } from "@/features/wallets/components/wallet-form";

export default function CreateWalletScreen() {
  const router = useRouter();
  const goBack = () => router.back();

  return <WalletForm onClose={goBack} onSaved={goBack} />;
}
