import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { Wallet } from "@/features/wallets/types";
import {
  ARC_ITEM_SPACING,
  clampIndex,
  getSettleIndex,
} from "@/features/wallets/utils/arc-layout";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH, MiniWalletCard } from "./mini-wallet-card";

/** Distance between neighbouring cards, and the drag that moves one card. */
const ITEM_SPACING = 76;
export const WHEEL_HEIGHT = MINI_CARD_HEIGHT + ITEM_SPACING * 2;
const CENTER_TOP = (WHEEL_HEIGHT - MINI_CARD_HEIGHT) / 2;

type WheelItemProps = {
  index: number;
  position: SharedValue<number>;
  /** 0 to 1: how strongly the chosen card reacts to a card held over it. */
  glow: SharedValue<number>;
  children: React.ReactNode;
};

function WheelItem({ index, position, glow, children }: WheelItemProps) {
  const style = useAnimatedStyle(() => {
    const offset = index - position.value;
    const distance = Math.abs(offset);
    const near = Math.min(distance, 1);

    return {
      opacity: distance >= 2 ? 0 : 1 - 0.55 * near,
      transform: [
        { translateY: offset * ITEM_SPACING },
        { scale: 1 - 0.14 * near + 0.08 * glow.value * (1 - near) },
      ],
    };
  });

  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: CENTER_TOP }, style]}>
      {children}
    </Animated.View>
  );
}

type TransferWheelProps = {
  wallets: Wallet[];
  /** The fractional index at the center. Owned by the parent. */
  position: SharedValue<number>;
  glow: SharedValue<number>;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  /** Called when the card already in the center is tapped. */
  onChoose: (index: number) => void;
  disabled?: boolean;
};

/** A vertical stack of wallet cards. Swipe up or down to pick one. */
export function TransferWheel({
  wallets,
  position,
  glow,
  selectedIndex,
  onSelectedIndexChange,
  onChoose,
  disabled = false,
}: TransferWheelProps) {
  const { colors } = useTheme();
  const startPosition = useSharedValue(0);
  const lastIndex = wallets.length - 1;
  // Built here because the gesture callbacks can't call getTimingConfig.
  const settle = getTimingConfig("normal", "enter");

  useAnimatedReaction(
    () => Math.round(position.value),
    (current, previous) => {
      if (previous !== null && current !== previous) {
        scheduleOnRN(onSelectedIndexChange, current);
      }
    },
  );

  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onActivate: () => {
      startPosition.value = position.value;
    },
    onUpdate: (event) => {
      position.value = clampIndex(
        startPosition.value - event.translationY / ITEM_SPACING,
        lastIndex,
      );
    },
    onDeactivate: (event) => {
      // getSettleIndex measures flicks in arc spacing, so convert to ours.
      const velocity = (event.velocityY * ARC_ITEM_SPACING) / ITEM_SPACING;

      position.value = withTiming(
        getSettleIndex(position.value, velocity, lastIndex),
        settle,
      );
    },
  });

  const ringStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 1 + 0.08 * glow.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        style={{ width: MINI_CARD_WIDTH, height: WHEEL_HEIGHT }}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              left: -4,
              top: CENTER_TOP - 4,
              width: MINI_CARD_WIDTH + 8,
              height: MINI_CARD_HEIGHT + 8,
              borderRadius: 18,
              borderWidth: 2,
              borderColor: colors.primary,
            },
            ringStyle,
          ]}
        />

        {wallets.map((wallet, index) => (
          <WheelItem key={wallet.id} index={index} position={position} glow={glow}>
            <Pressable
              disabled={disabled}
              onPress={() => {
                if (index === selectedIndex) {
                  onChoose(index);
                } else {
                  position.value = withTiming(index, settle);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={
                index === selectedIndex
                  ? `Transfer to ${wallet.name}`
                  : `Choose ${wallet.name}`
              }
              accessibilityState={{ selected: index === selectedIndex, disabled }}
            >
              <MiniWalletCard wallet={wallet} />
            </Pressable>
          </WheelItem>
        ))}
      </View>
    </GestureDetector>
  );
}
