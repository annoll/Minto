import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { getTimingConfig } from "../../../theme/reanimated-motion";

type StackedBarProps = {
  segments: readonly { color: string; value: number }[];
  /** What a full bar stands for. */
  total: number;
  height?: number;
  /** Read by screen readers in place of the drawing. */
  accessibilityLabel: string;
};

/** A thick bar filled by colored shares, side by side. */
export function StackedBar({
  segments,
  total,
  height = 22,
  accessibilityLabel,
}: StackedBarProps) {
  const filled = segments.reduce((sum, segment) => sum + segment.value, 0);
  const share = total > 0 ? Math.min(filled / total, 1) : 0;
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(share, getTimingConfig("slow", "enter"));
  }, [share, width]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="overflow-hidden rounded-full bg-surface-secondary"
      style={{ height }}
    >
      <Animated.View
        style={[
          {
            height,
            flexDirection: "row",
            gap: 2,
            borderRadius: height / 2,
            overflow: "hidden",
          },
          fillStyle,
        ]}
      >
        {segments.map((segment, index) => (
          <View key={index} style={{ flex: segment.value, backgroundColor: segment.color }} />
        ))}
      </Animated.View>
    </View>
  );
}
