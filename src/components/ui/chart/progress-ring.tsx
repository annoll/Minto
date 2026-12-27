import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";
import { getTimingConfig } from "../../../theme/reanimated-motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type ProgressRingProps = {
  /** From 0 to 1. */
  progress: number;
  color: string;
  /** Width and height. */
  size?: number;
  thickness?: number;
  /** A thin broken ring, for when there is nothing to measure against. */
  dashed?: boolean;
  /** A faint disc of the color behind the middle. On by default. */
  filled?: boolean;
  /** Shown in the middle. */
  children?: ReactNode;
};

/** A ring that fills clockwise from the top. */
export function ProgressRing({
  progress,
  color,
  size = 76,
  thickness = 6,
  dashed = false,
  filled = true,
  children,
}: ProgressRingProps) {
  const center = size / 2;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = useSharedValue(0);

  useEffect(() => {
    value.value = withTiming(
      Math.min(Math.max(progress, 0), 1),
      getTimingConfig("slow", "enter"),
    );
  }, [progress, value]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - value.value),
    // A round cap would otherwise leave a dot on an empty ring.
    strokeOpacity: value.value > 0 ? 1 : 0,
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={center} cy={center} r={radius} fill={color} fillOpacity={filled ? 0.1 : 0} />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeOpacity={dashed ? 0.5 : 0.18}
          strokeWidth={dashed ? 2 : thickness}
          strokeDasharray={dashed ? "4 6" : undefined}
        />
        <G transform={`rotate(-90 ${center} ${center})`}>
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            animatedProps={arcProps}
          />
        </G>
      </Svg>

      <View
        pointerEvents="none"
        className="items-center justify-center"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      >
        {children}
      </View>
    </View>
  );
}
