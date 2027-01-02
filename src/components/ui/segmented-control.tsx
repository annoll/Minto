import { useEffect, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";
import { Text } from "./text";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Shown in place of the label, which screen readers still say. */
  icon?: (color: string) => ReactNode;
};

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  /** "sm" and "xs" are shorter, fully rounded controls for headers. */
  size?: "md" | "sm" | "xs";
};

/**
 * A row of 2 to 4 mutually exclusive options, like iOS's segmented control.
 * The highlight slides to the selected one.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  size = "md",
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const isSmall = size !== "md";
  const rounded = isSmall ? "rounded-full" : "rounded-lg";
  const index = options.findIndex((option) => option.value === value);
  // Segments are equally wide, so the row's width places the highlight.
  const [rowWidth, setRowWidth] = useState(0);
  const segmentWidth = rowWidth / options.length;
  // Starts on the selection, so nothing slides when the control appears.
  const position = useSharedValue(index);

  useEffect(() => {
    position.value = withTiming(index, getTimingConfig("normal"));
  }, [index, position]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * segmentWidth }],
  }));

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={[
        "bg-surface-secondary p-1",
        isSmall ? "rounded-full" : "rounded-xl",
      ].join(" ")}
    >
      <View
        className="flex-row"
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      >
        {segmentWidth > 0 && index >= 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", top: 0, bottom: 0, left: 0, width: segmentWidth },
              highlightStyle,
            ]}
          >
            <View className={`flex-1 bg-primary ${rounded}`} />
          </Animated.View>
        ) : null}

        {options.map((option) => {
          const selected = option.value === value;

          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              hitSlop={size === "xs" ? 8 : isSmall ? 6 : undefined}
              className={[
                "flex-1 items-center justify-center",
                size === "xs" ? "h-7" : isSmall ? "h-8" : "h-10",
              ].join(" ")}
            >
              {option.icon ? (
                option.icon(selected ? colors.onPrimary : colors.textSecondary)
              ) : (
                <Text
                  className={[
                    size === "xs" ? "text-xs font-semibold" : "text-sm font-semibold",
                    selected ? "text-on-primary" : "text-text-secondary",
                  ].join(" ")}
                >
                  {option.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
