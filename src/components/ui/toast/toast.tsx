import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { palette } from "../../../theme";
import { useTheme } from "../../../theme/theme-provider";
import { Text } from "../text";
import type { ToastOptions, ToastVariant } from "./use-toast";

const ICONS = {
  success: "checkmark-circle",
  error: "close-circle",
  warning: "warning",
  info: "information-circle",
} as const satisfies Record<ToastVariant, string>;

type ToastProps = Omit<ToastOptions, "duration"> & {
  onDismiss: () => void;
};

/**
 * A small pill as wide as its text; a tap dismisses it. No shadow: on Android,
 * elevation shows through a view while it fades. Use `useToast()` to show one; `ToastProvider` renders
 * it.
 */
export function Toast({
  title,
  description,
  variant = "info",
  icon,
  action,
  onDismiss,
}: ToastProps) {
  const { colors, mode } = useTheme();

  const variantColors: Record<ToastVariant, string> = {
    success: colors.success,
    error: colors.expense,
    warning: colors.warning,
    info: colors.info,
  };
  // Green 700 keeps the small action label readable in light mode.
  const actionColor = mode === "dark" ? colors.primary : palette.green[700];

  return (
    <Pressable
      onPress={onDismiss}
      // Left off with an action, so a screen reader can still reach its button.
      accessible={!action}
      accessibilityHint="Dismisses the message"
      className="max-w-full active:opacity-80"
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className={[
          "flex-row items-center gap-2 border border-border bg-surface px-4 py-2.5",
          description ? "rounded-2xl" : "rounded-full",
        ].join(" ")}
      >
        <Ionicons name={icon ?? ICONS[variant]} size={18} color={variantColors[variant]} />

        <View className="shrink">
          {title ? (
            <Text numberOfLines={2} className="text-sm font-semibold text-text-primary">
              {title}
            </Text>
          ) : null}

          {description ? (
            <Text numberOfLines={3} className="text-xs text-text-secondary">
              {description}
            </Text>
          ) : null}
        </View>

        {action ? (
          <Pressable
            onPress={() => {
              onDismiss();
              action.onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            hitSlop={12}
            className="pl-2 active:opacity-70"
          >
            <Text className="text-sm font-semibold" style={{ color: actionColor }}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}
