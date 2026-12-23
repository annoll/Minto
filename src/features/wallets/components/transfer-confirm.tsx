import { useEffect } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { useTransfer } from "@/features/wallets/hooks/use-transfer";
import type { Wallet } from "@/features/wallets/types";
import { formatCurrency } from "@/lib/utils";
import { useFadeStyle, useSlideStyle } from "@/theme/reanimated-animations";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import { duration } from "@/theme/tokens";
import { MiniWalletCard } from "./mini-wallet-card";

type TransferConfirmProps = {
  source: Wallet;
  destination: Wallet;
  onChange: () => void;
  onDone: () => void;
};

/**
 * The two chosen wallets come together at the top, then the amount and confirm
 * button appear under them.
 */
export function TransferConfirm({
  source,
  destination,
  onChange,
  onDone,
}: TransferConfirmProps) {
  const { colors } = useTheme();
  const transfer = useTransfer({ source, destination, onDone });

  const cards = useSharedValue(0);
  const details = useSharedValue(0);
  const cardsFade = useFadeStyle(cards);
  const sourceSlide = useSlideStyle(cards, -32, "x");
  const destinationSlide = useSlideStyle(cards, 32, "x");
  const detailsFade = useFadeStyle(details);
  const detailsSlide = useSlideStyle(details, 16);

  useEffect(() => {
    cards.value = withTiming(1, getTimingConfig("moderate", "enter"));
    details.value = withDelay(
      duration.fast,
      withTiming(1, getTimingConfig("moderate", "enter")),
    );
  }, [cards, details]);

  return (
    <View className="gap-4">
      <Animated.View
        style={cardsFade}
        className="flex-row items-center justify-center gap-3"
      >
        <Animated.View style={sourceSlide}>
          <MiniWalletCard wallet={source} />
        </Animated.View>

        <Ionicons name="arrow-forward" size={20} color={colors.textSecondary} />

        <Animated.View style={destinationSlide}>
          <MiniWalletCard wallet={destination} />
        </Animated.View>
      </Animated.View>

      <Animated.View style={[{ gap: 12 }, detailsFade, detailsSlide]}>
        <MoneyInput
          tone="background"
          label="Amount"
          value={transfer.input}
          onChangeText={transfer.changeAmount}
          placeholder="0.00"
          editable={!transfer.isSaving}
          error={transfer.error}
          helperText={
            transfer.owed === undefined
              ? `Available: ${formatCurrency(source.balance)}`
              : `Owed: ${formatCurrency(transfer.owed)} · Available: ${formatCurrency(source.balance)}`
          }
        />

        <Button
          title={transfer.isPayment ? "Confirm payment" : "Confirm transfer"}
          pill
          disabled={!transfer.canSubmit}
          loading={transfer.isSaving}
          onPress={transfer.submit}
        />

        <Button
          title="Change wallet"
          variant="ghost"
          size="sm"
          disabled={transfer.isSaving}
          onPress={onChange}
        />
      </Animated.View>
    </View>
  );
}
