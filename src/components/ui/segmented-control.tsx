import { Pressable, View } from "react-native";
import { Text } from "./text";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  /** "sm" is a shorter, fully rounded control for headers. */
  size?: "md" | "sm";
};

/** A row of 2 to 4 mutually exclusive options, like iOS's segmented control. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  size = "md",
}: SegmentedControlProps<T>) {
  const isSmall = size === "sm";

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={[
        "flex-row bg-surface-secondary p-1",
        isSmall ? "rounded-full" : "rounded-xl",
      ].join(" ")}
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            hitSlop={isSmall ? 6 : undefined}
            className={[
              "flex-1 items-center justify-center border",
              isSmall ? "h-8 rounded-full" : "h-10 rounded-lg",
              selected ? "border-border bg-surface" : "border-transparent",
            ].join(" ")}
          >
            <Text
              className={[
                "text-sm font-semibold",
                selected ? "text-text-primary" : "text-text-secondary",
              ].join(" ")}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
