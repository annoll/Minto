import {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

/**
 * Reusable fade, slide and scale styles. Each one reads a shared `progress`
 * value, where 0 is hidden and 1 is fully shown. Drive the progress with the
 * motion tokens, and one value can power several styles at once:
 *
 *   const progress = useSharedValue(0);
 *   const fade = useFadeStyle(progress);
 *   const slide = useSlideStyle(progress, 24);
 *   progress.value = withTiming(1, getTimingConfig("normal", "enter"));
 *
 *   <Animated.View style={[fade, slide]} />
 */
export function useFadeStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({ opacity: progress.value }));
}

/**
 * Slides in from `distance` pixels below. A negative distance comes from above.
 * With `axis` "x", a positive distance comes from the right.
 */
export function useSlideStyle(
  progress: SharedValue<number>,
  distance: number,
  axis: "x" | "y" = "y",
) {
  return useAnimatedStyle(() => {
    const offset = (1 - progress.value) * distance;

    return {
      transform: [axis === "x" ? { translateX: offset } : { translateY: offset }],
    };
  });
}

/** Grows from `from` (for example 0.9) to full size. */
export function useScaleStyle(progress: SharedValue<number>, from = 0.9) {
  return useAnimatedStyle(() => ({
    transform: [{ scale: from + (1 - from) * progress.value }],
  }));
}
