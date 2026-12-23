import { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { getTransferDestinations } from "@/features/wallets/utils/transfer-destinations";
import { useFadeStyle, useSlideStyle } from "@/theme/reanimated-animations";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH, MiniWalletCard } from "./mini-wallet-card";
import { TransferWheel, WHEEL_HEIGHT } from "./transfer-wheel";

/** How far across the card must be dragged before letting go picks the wallet. */
const DROP_THRESHOLD = 0.6;

function Chevron({ index, phase }: { index: number; phase: SharedValue<number> }) {
  const { colors } = useTheme();
  // A highlight that travels from the first chevron to the last.
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + 0.75 * Math.max(0, 1 - Math.abs(phase.value * 4 - (index + 0.5))),
  }));

  return (
    <Animated.View style={[{ marginHorizontal: -3 }, style]}>
      <Ionicons name="chevron-forward" size={20} color={colors.primary} />
    </Animated.View>
  );
}

/** The two chosen wallets side by side, once the card has been dropped. */
function DockedWallets({
  source,
  destination,
  onChange,
}: {
  source: Wallet;
  destination: Wallet;
  onChange: () => void;
}) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  const fade = useFadeStyle(progress);
  const slide = useSlideStyle(progress, 24);

  useEffect(() => {
    progress.value = withTiming(1, getTimingConfig("moderate", "enter"));
  }, [progress]);

  return (
    <Animated.View style={[{ gap: 16 }, fade, slide]}>
      <View className="flex-row items-center justify-center gap-3">
        <MiniWalletCard wallet={source} />
        <Ionicons name="arrow-forward" size={20} color={colors.textSecondary} />
        <MiniWalletCard wallet={destination} />
      </View>

      <Text className="text-center text-sm text-text-secondary">
        Entering the amount and confirming come next.
      </Text>

      <Button title="Change wallet" variant="secondary" pill onPress={onChange} />
    </Animated.View>
  );
}

type TransferFormProps = {
  source: Wallet;
  wallets: Wallet[];
};

/**
 * Content of the transfer sheet: swipe the right side to pick a wallet, then
 * drag the source card onto it. Tapping the picked card does the same.
 */
export function TransferForm({ source, wallets }: TransferFormProps) {
  const destinations = getTransferDestinations(wallets, source.id);
  const canTransfer = destinations.length > 0 && source.balance > 0;

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [destination, setDestination] = useState<Wallet | null>(null);

  const position = useSharedValue(0);
  const dragX = useSharedValue(0);
  const distance = useSharedValue(0);
  const isArmed = useSharedValue(false);
  const glow = useSharedValue(0);
  const phase = useSharedValue(0);
  // Built here because the gesture callbacks can't call getTimingConfig.
  const settle = getTimingConfig("normal", "enter");

  useEffect(() => {
    phase.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.linear }),
      -1,
    );
  }, [phase]);

  function tick() {
    // Not every device can vibrate, and that's fine.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }

  function choose(index: number) {
    if (canTransfer) setDestination(destinations[index] ?? null);
  }

  function reset() {
    dragX.value = 0;
    isArmed.value = false;
    glow.value = 0;
    setDestination(null);
  }

  useAnimatedReaction(
    () => isArmed.value,
    (armed, wasArmed) => {
      if (wasArmed === null || armed === wasArmed) return;

      glow.value = withTiming(armed ? 1 : 0, settle);
      if (armed) scheduleOnRN(tick);
    },
  );

  const pan = usePanGesture({
    enabled: canTransfer,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onUpdate: (event) => {
      const x = Math.min(Math.max(event.translationX, 0), distance.value);

      dragX.value = x;
      isArmed.value = distance.value > 0 && x >= distance.value * DROP_THRESHOLD;
    },
    onDeactivate: () => {
      if (!isArmed.value) {
        dragX.value = withTiming(0, settle);
        return;
      }

      dragX.value = withTiming(distance.value, settle, (finished) => {
        if (finished) scheduleOnRN(choose, Math.round(position.value));
      });
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.value }],
  }));

  // The hint gets out of the way as the card moves over it.
  const hintStyle = useAnimatedStyle(() => ({
    opacity:
      distance.value > 0 ? Math.max(1 - (2 * dragX.value) / distance.value, 0) : 1,
  }));

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">Transfer</Text>
        <Text className="text-sm text-text-secondary">
          {destinations.length === 0
            ? "Add another wallet to transfer to."
            : source.balance <= 0
              ? `${source.name} has no balance to transfer.`
              : "Swipe to pick a wallet, then drag the card to it."}
        </Text>
      </View>

      {destination ? (
        <DockedWallets source={source} destination={destination} onChange={reset} />
      ) : (
        <View
          style={{ height: WHEEL_HEIGHT }}
          onLayout={(event) => {
            distance.value = event.nativeEvent.layout.width - MINI_CARD_WIDTH;
          }}
        >
          {destinations.length > 0 ? (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: MINI_CARD_WIDTH,
                    right: MINI_CARD_WIDTH,
                    alignItems: "center",
                    justifyContent: "center",
                  },
                  hintStyle,
                ]}
              >
                <View style={{ flexDirection: "row" }}>
                  <Chevron index={0} phase={phase} />
                  <Chevron index={1} phase={phase} />
                  <Chevron index={2} phase={phase} />
                </View>
                <Text className="text-xs text-text-secondary">Drag</Text>
              </Animated.View>

              <View style={{ position: "absolute", top: 0, right: 0 }}>
                <TransferWheel
                  wallets={destinations}
                  position={position}
                  glow={glow}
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
