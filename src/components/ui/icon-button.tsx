import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { PressableScale } from "./pressable-scale";

type IconButtonProps = {
  /** An Ionicons name. Use the filled version (no "-outline"). */
  icon: ComponentProps<typeof Ionicons>["name"];
  /** Read out by screen readers, since the button has no text. */
  label: string;
  onPress?: () => void;
  /** "danger" tints the icon red, for actions like delete. */
  tone?: "default" | "danger";
  /** A button with no `onPress` is shown dimmed and can't be pressed. */
  disabled?: boolean;
};

/** A round icon button that shrinks slightly when pressed. */
export function IconButton({
  icon,
  label,
  onPress,
  tone = "default",
  disabled,
}: IconButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || !onPress;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      className="h-11 w-11 items-center justify-center rounded-full bg-surface"
      style={isDisabled ? { opacity: 0.4 } : undefined}
    >
      <Ionicons
        name={icon}
        size={21}
        color={tone === "danger" ? colors.expense : colors.textPrimary}
      />
    </PressableScale>
  );
}
