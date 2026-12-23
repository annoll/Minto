import { useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { getCreditUsage } from "@/features/wallets/utils/credit-usage";
import { getPaymentSources } from "@/features/wallets/utils/transfer-destinations";
import { DragHint, GlowRing, resetDrop, useDropTarget } from "./drop-target";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH, MiniWalletCard } from "./mini-wallet-card";
import { TransferConfirm } from "./transfer-confirm";
import { TransferWheel, WHEEL_HEIGHT } from "./transfer-wheel";

const CENTER_TOP = (WHEEL_HEIGHT - MINI_CARD_HEIGHT) / 2;

type PayCardFormProps = {
  /** The credit wallet being paid. */
  card: Wallet;
  wallets: Wallet[];
  /** Runs after a payment is saved. */
  onDone: () => void;
};

/**
 * Content of the pay card sheet: swipe the left side to pick what to pay
 * with, then drag it onto the card. Tapping the picked wallet does the same.
 */
export function PayCardForm({ card, wallets, onDone }: PayCardFormProps) {
  const sources = getPaymentSources(wallets);
  const owed = getCreditUsage(card.balance, card.creditLimit).used;
  const canPay = owed > 0 && sources.length > 0;

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [source, setSource] = useState<Wallet | null>(null);

  const position = useSharedValue(0);
  const target = useDropTarget();
  const { distance, glow } = target;

  function choose(index: number) {
    if (canPay) setSource(sources[index] ?? null);
  }

  function reset() {
    resetDrop(target);
    setSource(null);
  }

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.08 * glow.value }],
  }));

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">Pay card</Text>
        {source ? null : (
          <Text className="text-sm text-text-secondary">
            {owed === 0
              ? `Nothing to pay on ${card.name}.`
              : sources.length === 0
                ? "No wallet has money to pay with."
                : "Swipe to pick a wallet, then drag it to the card."}
          </Text>
        )}
      </View>

      {source ? (
        <TransferConfirm
          source={source}
          destination={card}
          onChange={reset}
          onDone={onDone}
        />
      ) : canPay ? (
        <View
          style={{ height: WHEEL_HEIGHT }}
          onLayout={(event) => {
            distance.value = event.nativeEvent.layout.width - MINI_CARD_WIDTH;
          }}
        >
          <DragHint target={target} />

          <View style={{ position: "absolute", top: 0, right: 0 }}>
            <GlowRing glow={glow} top={CENTER_TOP} />
            <Animated.View
              accessible
              accessibilityLabel={`To ${card.name}`}
              style={[{ marginTop: CENTER_TOP }, cardStyle]}
            >
              <MiniWalletCard wallet={card} />
            </Animated.View>
          </View>

          {/* Drawn last, so the dragged card slides over the credit card. */}
          <View style={{ position: "absolute", top: 0, left: 0 }}>
            <TransferWheel
              wallets={sources}
              position={position}
              dragTarget={target}
              chooseLabel={(name) => `Pay from ${name}`}
              selectedIndex={selectedIndex}
              onSelectedIndexChange={setSelectedIndex}
              onChoose={choose}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
