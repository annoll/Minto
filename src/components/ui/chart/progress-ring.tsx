import { useEffect, useId, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient, Stop } from "react-native-svg";
import { getTimingConfig } from "../../../theme/reanimated-motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Soft light around the arc: how much wider than it, and how strong. */
const GLOW_LAYERS = [
  { spread: 18, opacity: 0.05 },
  { spread: 12, opacity: 0.08 },
  { spread: 6, opacity: 0.14 },
];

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
  /** Start and end colors of the arc. It is `color` all over without them. */
  gradient?: readonly [string, string];
  /** A soft light around the arc. The ring shrinks a little to make room. */
  glow?: boolean;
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
  gradient,
  glow = false,
  children,
}: ProgressRingProps) {
  const center = size / 2;
  const glowRoom = glow ? GLOW_LAYERS[0]!.spread : 0;
  const radius = (size - thickness - glowRoom) / 2;
  const gradientId = useId();
  const arcColor = gradient ? `url(#${gradientId})` : color;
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
        {gradient ? (
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={gradient[0]} />
              <Stop offset="1" stopColor={gradient[1]} />
            </LinearGradient>
          </Defs>
        ) : null}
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
          {glow
            ? GLOW_LAYERS.map((layer) => (
                <AnimatedCircle
                  key={layer.spread}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={color}
                  opacity={layer.opacity}
                  strokeWidth={thickness + layer.spread}
                  strokeLinecap="round"
                  strokeDasharray={`${circumference} ${circumference}`}
                  animatedProps={arcProps}
                />
              ))
            : null}
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={arcColor}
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
