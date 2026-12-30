import { useState } from "react";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { useTheme } from "@/theme/theme-provider";
import { AdjustBalanceForm } from "./adjust-balance-form";
import { PayCardForm } from "./pay-card-form";
import { TransferForm } from "./transfer-form";

type WalletQuickActionsProps = {
  wallet: Wallet;
  /** Every wallet, to choose a transfer destination from. */
  wallets: Wallet[];
  /** Runs after an action changes wallet balances. */
  onChanged: () => void;
};

function Action({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-16 flex-1 items-center justify-center gap-1 rounded-2xl bg-surface py-3"
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text className="text-sm font-semibold text-text-primary">{label}</Text>
    </PressableScale>
  );
}

/** Shortcuts on the details: credit wallets get paid, the rest move money. */
export function WalletQuickActions({ wallet, wallets, onChanged }: WalletQuickActionsProps) {
  const [isTransferring, setIsTransferring] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);

  return (
    <View className="flex-row gap-3">
      {wallet.type !== "credit" ? (
        <>
          <Action label="Transfer" icon="swap-horizontal" onPress={() => setIsTransferring(true)} />
          <Action label="Adjust" icon="options-outline" onPress={() => setIsAdjusting(true)} />
        </>
      ) : (
        <Action label="Pay card" icon="card-outline" onPress={() => setIsPaying(true)} />
      )}

      <BottomSheet visible={isTransferring} onClose={() => setIsTransferring(false)}>
        <TransferForm
          source={wallet}
          wallets={wallets}
          onDone={() => {
            setIsTransferring(false);
            onChanged();
          }}
        />
      </BottomSheet>

      <BottomSheet visible={isPaying} onClose={() => setIsPaying(false)}>
        <PayCardForm
          card={wallet}
          wallets={wallets}
          onDone={() => {
            setIsPaying(false);
            onChanged();
          }}
        />
      </BottomSheet>

      <BottomSheet visible={isAdjusting} onClose={() => setIsAdjusting(false)}>
        <AdjustBalanceForm
          wallet={wallet}
          onDone={() => {
            setIsAdjusting(false);
            onChanged();
          }}
        />
      </BottomSheet>
    </View>
  );
}
