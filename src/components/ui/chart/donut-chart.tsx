import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { useTheme } from "../../../theme/theme-provider";
import { getDonutArcs, type DonutSegment } from "./donut-segments";

type DonutChartProps = {
  segments: readonly DonutSegment[];
  /** Width and height. */
  size: number;
  thickness?: number;
  /** Space between segments. */
  gap?: number;
  /** The ring behind the segments, seen when there are none. */
  trackColor?: string;
  /** Read by screen readers in place of the drawing. */
  accessibilityLabel: string;
  /** Shown in the hole. */
  children?: ReactNode;
};

/** A ring split into colored shares, starting at the top and going clockwise. */
export function DonutChart({
  segments,
  size,
  thickness = 10,
  gap = 2,
  trackColor,
  accessibilityLabel,
  children,
}: DonutChartProps) {
  const { colors } = useTheme();
  const center = size / 2;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const ring = {
    cx: center,
    cy: center,
    r: radius,
    strokeWidth: thickness,
    fill: "none",
  };

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size}>
        <Circle {...ring} stroke={trackColor ?? colors.surfaceSecondary} />
        <G transform={`rotate(-90 ${center} ${center})`}>
          {getDonutArcs(segments, circumference, gap).map((arc, index) => (
            <Circle
              key={index}
              {...ring}
              stroke={arc.color}
              strokeDasharray={`${arc.length} ${circumference}`}
              strokeDashoffset={-arc.start}
            />
          ))}
        </G>
      </Svg>

      {children ? (
        <View
          pointerEvents="none"
          className="items-center justify-center"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}
