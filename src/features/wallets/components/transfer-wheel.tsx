import { Pressable, View } from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
} from "react-native-gesture-handler";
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
import { followDrag, GlowRing, releaseDrag, type DropTarget } from "./drop-target";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH, MiniWalletCard } from "./mini-wallet-card";

/** Distance between neighbouring cards, and the drag that moves one card. */
const ITEM_SPACING = 76;
export const WHEEL_HEIGHT = MINI_CARD_HEIGHT + ITEM_SPACING * 2;
const CENTER_TOP = (WHEEL_HEIGHT - MINI_CARD_HEIGHT) / 2;

type WheelItemProps = {
  index: number;
  position: SharedValue<number>;
  glow?: SharedValue<number>;
  dragTarget?: DropTarget;
  children: React.ReactNode;
};

function WheelItem({ index, position, glow, dragTarget, children }: WheelItemProps) {
  const style = useAnimatedStyle(() => {
    const offset = index - position.value;
    const distance = Math.abs(offset);
    const near = Math.min(distance, 1);

    return {
      opacity: distance >= 2 ? 0 : 1 - 0.55 * near,
      transform: [
        // Only the card in the center moves sideways.
        { translateX: (dragTarget?.dragX.value ?? 0) * (1 - near) },
        { translateY: offset * ITEM_SPACING },
        { scale: 1 - 0.14 * near + 0.08 * (glow?.value ?? 0) * (1 - near) },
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
  /** Set when the center card is being dragged onto, to outline it. */
  glow?: SharedValue<number>;
  /** Set to let the center card be dragged sideways onto another card. */
  dragTarget?: DropTarget;
  /** The screen reader label of the center card. */
  chooseLabel: (walletName: string) => string;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  /** Called when the center card is tapped or dropped on its target. */
  onChoose: (index: number) => void;
  disabled?: boolean;
};

/** A vertical stack of wallet cards. Swipe up or down to pick one. */
export function TransferWheel({
  wallets,
  position,
  glow,
  dragTarget,
  chooseLabel,
  selectedIndex,
  onSelectedIndexChange,
  onChoose,
  disabled = false,
}: TransferWheelProps) {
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

  // Two separate gestures, so whichever direction moves far enough first wins.
  // Reading the direction from the first update doesn't work: Android restarts
  // the translation from zero when a pan activates.
  const scroll = usePanGesture({
    enabled: !disabled,
    // A draggable wheel waits a bit longer, so a slanted drag isn't a scroll.
    activeOffsetY: dragTarget ? [-10, 10] : [-6, 6],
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

  const drag = usePanGesture({
    enabled: !disabled && dragTarget !== undefined,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onUpdate: (event) => {
      if (dragTarget) followDrag(dragTarget, event.translationX);
    },
    onDeactivate: () => {
      if (dragTarget) {
        releaseDrag(dragTarget, settle, onChoose, Math.round(position.value));
      }
    },
  });

  const gesture = useCompetingGestures(scroll, drag);

  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        style={{ width: MINI_CARD_WIDTH, height: WHEEL_HEIGHT }}
      >
        {glow ? <GlowRing glow={glow} top={CENTER_TOP} /> : null}

        {wallets.map((wallet, index) => (
          <WheelItem
            key={wallet.id}
            index={index}
            position={position}
            glow={glow}
            dragTarget={dragTarget}
          >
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
                  ? chooseLabel(wallet.name)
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
