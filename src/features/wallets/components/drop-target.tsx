/**
 * The drag-one-card-onto-another interaction shared by transfers and card
 * payments: how far the card has moved, when letting go counts, the haptic
 * and glow that say so, and the animated hint between the two cards.
 */
import { useEffect } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
  type WithTimingConfig,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Text } from "@/components/ui/text";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import { MINI_CARD_HEIGHT, MINI_CARD_WIDTH } from "./mini-wallet-card";

/** How far across the card must be dragged before letting go picks the wallet. */
const DROP_THRESHOLD = 0.6;

export type DropTarget = {
  /** How far the dragged card has moved, in pixels. */
  dragX: SharedValue<number>;
  /** How far it has to move to sit on the other card. */
  distance: SharedValue<number>;
  /** True while letting go would pick the wallet. */
  isArmed: SharedValue<boolean>;
  /** 0 to 1, for the card being dragged onto. */
  glow: SharedValue<number>;
};

function tick() {
  // Not every device can vibrate, and that's fine.
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function useDropTarget(): DropTarget {
  const dragX = useSharedValue(0);
  const distance = useSharedValue(0);
  const isArmed = useSharedValue(false);
  const glow = useSharedValue(0);
  // Built here because worklets can't call getTimingConfig.
  const settle = getTimingConfig("normal", "enter");

  useAnimatedReaction(
    () => isArmed.value,
    (armed, wasArmed) => {
      if (wasArmed === null || armed === wasArmed) return;

      glow.value = withTiming(armed ? 1 : 0, settle);
      if (armed) scheduleOnRN(tick);
    },
  );

  return { dragX, distance, isArmed, glow };
}

export function resetDrop({ dragX, isArmed, glow }: DropTarget) {
  dragX.value = 0;
  isArmed.value = false;
  glow.value = 0;
}

/** Moves the card with the finger. */
export function followDrag(target: DropTarget, translationX: number) {
  "worklet";

  const distance = target.distance.value;
  const x = Math.min(Math.max(translationX, 0), distance);

  target.dragX.value = x;
  target.isArmed.value = distance > 0 && x >= distance * DROP_THRESHOLD;
}

/** Docks the card if it was far enough, otherwise sends it back. */
export function releaseDrag(
  target: DropTarget,
  settle: WithTimingConfig,
  onDrop: (index: number) => void,
  index: number,
) {
  "worklet";

  if (!target.isArmed.value) {
    target.dragX.value = withTiming(0, settle);
    return;
  }

  target.dragX.value = withTiming(target.distance.value, settle, (finished) => {
    if (finished) scheduleOnRN(onDrop, index);
  });
}

/** An outline that appears around a card when the other one is over it. */
export function GlowRing({ glow, top }: { glow: SharedValue<number>; top: number }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 1 + 0.08 * glow.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: -4,
          top: top - 4,
          width: MINI_CARD_WIDTH + 8,
          height: MINI_CARD_HEIGHT + 8,
          borderRadius: 18,
          borderWidth: 2,
          borderColor: colors.primaryText,
        },
        style,
      ]}
    />
  );
}

function Chevron({ index, phase }: { index: number; phase: SharedValue<number> }) {
  const { colors } = useTheme();
  // A highlight that travels from the first chevron to the last.
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + 0.75 * Math.max(0, 1 - Math.abs(phase.value * 4 - (index + 0.5))),
  }));

  return (
    <Animated.View style={[{ marginHorizontal: -3 }, style]}>
      <Ionicons name="chevron-forward" size={20} color={colors.primaryText} />
    </Animated.View>
  );
}

/** Fills the space between the two cards with "› › › Drag". */
export function DragHint({ target }: { target: DropTarget }) {
  const { dragX, distance } = target;
  const phase = useSharedValue(0);

  useEffect(() => {
    phase.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.linear }),
      -1,
    );
  }, [phase]);

  // The hint gets out of the way as the card moves over it.
  const style = useAnimatedStyle(() => ({
    opacity:
      distance.value > 0 ? Math.max(1 - (2 * dragX.value) / distance.value, 0) : 1,
  }));

  return (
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
        style,
      ]}
    >
      <View style={{ flexDirection: "row" }}>
        <Chevron index={0} phase={phase} />
        <Chevron index={1} phase={phase} />
        <Chevron index={2} phase={phase} />
      </View>
      <Text className="text-xs text-text-secondary">Drag</Text>
    </Animated.View>
  );
}
