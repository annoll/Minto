import { useState } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { getTransferDestinations } from "@/features/wallets/utils/transfer-destinations";
import { getTimingConfig } from "@/theme/reanimated-motion";
import {
  DragHint,
  followDrag,
  releaseDrag,
  resetDrop,
  useDropTarget,
} from "./drop-target";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH, MiniWalletCard } from "./mini-wallet-card";
import { TransferConfirm } from "./transfer-confirm";
import { TransferWheel, WHEEL_HEIGHT } from "./transfer-wheel";

type TransferFormProps = {
  source: Wallet;
  wallets: Wallet[];
  /** Runs after a transfer is saved. */
  onDone: () => void;
};

/**
 * Content of the transfer sheet: swipe the right side to pick a wallet, then
 * drag the source card onto it. Tapping the picked card does the same.
 */
export function TransferForm({ source, wallets, onDone }: TransferFormProps) {
  const destinations = getTransferDestinations(wallets, source.id);
  const canTransfer = destinations.length > 0 && source.balance > 0;

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [destination, setDestination] = useState<Wallet | null>(null);

  const position = useSharedValue(0);
  const target = useDropTarget();
  // Built here because the gesture callbacks can't call getTimingConfig.
  const settle = getTimingConfig("normal", "enter");

  function choose(index: number) {
    if (canTransfer) setDestination(destinations[index] ?? null);
  }

  function reset() {
    resetDrop(target);
    setDestination(null);
  }

  const pan = usePanGesture({
    enabled: canTransfer,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onUpdate: (event) => {
      followDrag(target, event.translationX);
    },
    onDeactivate: () => {
      releaseDrag(target, settle, choose, Math.round(position.value));
    },
  });

  const { dragX, distance, glow } = target;
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.value }],
  }));

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">Transfer</Text>
        {destination ? null : (
          <Text className="text-sm text-text-secondary">
            {destinations.length === 0
              ? "Add another wallet to transfer to."
              : source.balance <= 0
                ? `${source.name} has no balance to transfer.`
                : "Swipe to pick a wallet, then drag the card to it."}
          </Text>
        )}
      </View>

      {destination ? (
        <TransferConfirm
          source={source}
          destination={destination}
          onChange={reset}
          onDone={onDone}
        />
      ) : (
        <View
          style={{ height: WHEEL_HEIGHT }}
          onLayout={(event) => {
            distance.value = event.nativeEvent.layout.width - MINI_CARD_WIDTH;
          }}
        >
          {destinations.length > 0 ? (
            <>
              <DragHint target={target} />

              <View style={{ position: "absolute", top: 0, right: 0 }}>
                <TransferWheel
                  wallets={destinations}
                  position={position}
                  glow={glow}
                  chooseLabel={(name) => `Transfer to ${name}`}
                  selectedIndex={selectedIndex}
                  onSelectedIndexChange={setSelectedIndex}
                  onChoose={choose}
                  disabled={!canTransfer}
                />
              </View>
            </>
          ) : null}

          {/* Drawn last, so it slides over the wheel. */}
          <GestureDetector gesture={pan}>
            <Animated.View
              accessible
              accessibilityLabel={`From ${source.name}`}
              style={[
                {
                  position: "absolute",
                  left: 0,
                  top: (WHEEL_HEIGHT - MINI_CARD_HEIGHT) / 2,
                },
                cardStyle,
              ]}
            >
              <MiniWalletCard wallet={source} />
            </Animated.View>
          </GestureDetector>
        </View>
      )}
    </View>
  );
}
