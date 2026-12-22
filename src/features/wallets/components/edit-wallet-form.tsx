import { View } from "react-native";
import { EmptyState, LoadingState } from "@/components/ui";
import { useWallet } from "@/features/wallets/hooks/use-wallet";
import { WalletForm } from "./wallet-form";

type EditWalletFormProps = {
  walletId: string;
  onClose: () => void;
  onSaved: () => void;
};

/** Loads the wallet first, so the form starts with its saved values. */
export function EditWalletForm({ walletId, onClose, onSaved }: EditWalletFormProps) {
  const { wallet, isLoading } = useWallet(walletId);

  if (wallet) {
    return <WalletForm wallet={wallet} onClose={onClose} onSaved={onSaved} />;
  }

  return (
    <View className="flex-1 justify-center bg-background">
      {isLoading ? (
        <LoadingState />
      ) : (
        <EmptyState
          title="Couldn't open this wallet"
          actionLabel="Go back"
          onAction={onClose}
        />
      )}
    </View>
  );
}
