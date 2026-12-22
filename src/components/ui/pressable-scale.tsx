import type { ComponentProps } from "react";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { getTimingConfig } from "../../theme/reanimated-motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = ComponentProps<typeof Pressable> & {
  /** How small it gets while pressed. 1 means no scaling. */
  scaleTo?: number;
};

/**
 * A Pressable that shrinks slightly while pressed. Use it in place of
 * `Pressable` for buttons, cards and rows. It takes the same props, including
 * `className`.
 */
export function PressableScale({
  scaleTo = 0.96,
  disabled,
  onPressIn,
  onPressOut,
  style,
  ...props
}: PressableScaleProps) {
  const scale = useSharedValue(1);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled) scale.value = withTiming(scaleTo, getTimingConfig("fast"));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.value = withTiming(1, getTimingConfig("fast"));
        onPressOut?.(event);
      }}
      style={[style as never, scaleStyle]}
    />
  );
}
