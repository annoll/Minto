import { Easing, type WithTimingConfig } from "react-native-reanimated";
import { duration, easing } from "./tokens";

/**
 * Maps the easing tokens (plain strings, so they stay usable in tests and
 * web code) to Reanimated easing functions.
 */
const EASING_FUNCTIONS = {
  easeInOut: Easing.inOut(Easing.ease),
  easeOut: Easing.out(Easing.ease),
  easeIn: Easing.in(Easing.ease),
} as const;

/**
 * A `withTiming` config built from the motion tokens.
 * Defaults to the `normal` duration with the `standard` easing.
 *
 *   progress.value = withTiming(80, getTimingConfig());
 *   scale.value = withTiming(0.96, getTimingConfig("fast"));
 */
export function getTimingConfig(
  durationKey: keyof typeof duration = "normal",
  easingKey: keyof typeof easing = "standard",
): WithTimingConfig {
  return {
    duration: duration[durationKey],
    easing: EASING_FUNCTIONS[easing[easingKey]],
  };
}
