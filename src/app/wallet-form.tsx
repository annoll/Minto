import { useRouter } from "expo-router";
import { WalletForm } from "@/features/wallets/components/wallet-form";

export default function WalletFormRoute() {
  const router = useRouter();

  return <WalletForm onClose={() => router.back()} onSaved={() => router.back()} />;
}
