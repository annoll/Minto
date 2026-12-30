import { useEffect, type ReactNode } from "react";
import Animated, { useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useFadeStyle, useSlideStyle } from "../../theme/reanimated-animations";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { duration } from "../../theme/tokens";

/** How far below its place the content starts. */
const RISE = 8;

/**
 * Fades and lifts its content into place once, each `index` a beat after the
 * one before. It waits a moment first, so a closing screen doesn't hide it.
 */
export function Appear({ index, children }: { index: number; children: ReactNode }) {
  const progress = useSharedValue(0);
  const fade = useFadeStyle(progress);
  const slide = useSlideStyle(progress, RISE);

  useEffect(() => {
    progress.value = withDelay(
      duration.moderate + index * duration.instant,
      withTiming(1, getTimingConfig("normal", "enter")),
    );
  }, [index, progress]);

  return <Animated.View style={[fade, slide]}>{children}</Animated.View>;
}
