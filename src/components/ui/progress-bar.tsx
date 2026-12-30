import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";

type ProgressBarProps = {
  /** 0 to 100. Values outside that range are clamped. */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
  /** Animate the fill when `progress` changes. On by default. */
  animated?: boolean;
  accessibilityLabel?: string;
};

export function ProgressBar({
  progress,
  color,
  trackColor = "#E1E7E3",
  height = 8,
  animated = true,
  accessibilityLabel,
}: ProgressBarProps) {
  const { colors } = useTheme();
  const percentage = Math.min(Math.max(progress, 0), 100);
  const fill = useSharedValue(animated ? 0 : percentage);

  useEffect(() => {
    fill.value = animated
      ? withTiming(percentage, getTimingConfig("normal", "standard"))
      : percentage;
  }, [animated, fill, percentage]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.value}%`,
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percentage) }}
      className="w-full overflow-hidden rounded-full"
      style={{ height, backgroundColor: trackColor }}
    >
      <Animated.View
        style={[
          { height: "100%", borderRadius: height / 2, backgroundColor: color ?? colors.primary },
          fillStyle,
        ]}
      />
    </View>
  );
}
