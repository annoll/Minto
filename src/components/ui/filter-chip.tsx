import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import { palette } from "../../theme";
import { useTheme } from "../../theme/theme-provider";
import { PressableScale } from "./pressable-scale";
import { Text } from "./text";

type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** An Ionicons name, shown before the label. */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** "sm" is for tight spots. Its touch area stays close to 44px tall. */
  size?: "md" | "sm";
};

/**
 * A small pill for filtering a list, such as "All", "Expense" or "This month".
 * It is a toggle: pass `selected` and flip it in `onPress`. Put several in a
 * horizontal ScrollView or a `flex-row flex-wrap gap-2` View.
 */
export function FilterChip({
  label,
  selected,
  onPress,
  icon,
  size = "md",
}: FilterChipProps) {
  const { colors, mode } = useTheme();
  const isSmall = size === "sm";
  const height = isSmall ? 30 : 36;

  // Green 700 keeps the small label readable on the pale selected background in
  // light mode, the same as the tab bar; dark mode already passes with primary.
  const selectedColor = mode === "dark" ? colors.primary : palette.green[700];
  const contentColor = selected ? selectedColor : colors.textSecondary;

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={isSmall ? 7 : 4}
      style={{
        height,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: isSmall ? 4 : 6,
        paddingHorizontal: isSmall ? 11 : 14,
        borderRadius: height / 2,
        borderWidth: 1,
        borderColor: selected ? selectedColor : colors.border,
        backgroundColor: selected ? colors.primarySubtle : colors.surface,
      }}
    >
      {icon ? <Ionicons name={icon} size={isSmall ? 14 : 16} color={contentColor} /> : null}

      <Text
        numberOfLines={1}
        className={isSmall ? "text-xs font-semibold" : "text-sm font-semibold"}
        style={{ color: contentColor }}
      >
        {label}
      </Text>
    </PressableScale>
  );
}
