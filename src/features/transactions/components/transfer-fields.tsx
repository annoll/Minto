import { View } from "react-native";
import { IconButton } from "@/components/ui";
import type { Wallet } from "@/features/wallets/types";
import type { getTransferChoices } from "@/features/wallets/utils/transfer-destinations";
import { WalletSelector } from "./wallet-selector";

type TransferFieldsProps = {
  choices: ReturnType<typeof getTransferChoices<Wallet>>;
  /** The destination is a card. A card can't be swapped into "From". */
  isPayment: boolean;
  onChangeSource: (id: string) => void;
  onChangeDestination: (id: string) => void;
  onSwap: () => void;
};

/** The From and To of a transfer, with a button to swap them. */
export function TransferFields({
  choices,
  isPayment,
  onChangeSource,
  onChangeDestination,
  onSwap,
}: TransferFieldsProps) {
  const { sources, source, destinations, destination } = choices;
  const canSwap = !!source && !!destination && !isPayment;

  return (
    <View className="flex-row items-center gap-1.5 px-5">
      <View className="flex-1">
        <WalletSelector
          label="From"
          wallets={sources}
          selected={source}
          title="Transfer from"
          onChange={onChangeSource}
        />
      </View>

      <IconButton
        icon="swap-horizontal"
        label="Swap wallets"
        disabled={!canSwap}
        onPress={onSwap}
      />

      <View className="flex-1">
        <WalletSelector
          label="To"
          wallets={destinations}
          selected={destination}
          title={isPayment ? "Card to pay" : "Transfer to"}
          onChange={onChangeDestination}
        />
      </View>
    </View>
  );
}
