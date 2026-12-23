import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { palette } from "../../../theme";
import { useTheme } from "../../../theme/theme-provider";
import { elevation } from "../../../theme/tokens/elevation";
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

/** The card itself. Use `useToast()` to show one; `ToastProvider` renders it. */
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
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface py-3 pl-4 pr-2"
      style={elevation.lg}
    >
      <Ionicons name={icon ?? ICONS[variant]} size={24} color={variantColors[variant]} />

      <View className="flex-1 gap-0.5">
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
          hitSlop={8}
          className="px-1 py-2 active:opacity-70"
        >
          <Text className="text-sm font-semibold" style={{ color: actionColor }}>
            {action.label}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        className="h-11 w-9 items-center justify-center active:opacity-70"
      >
        <Ionicons name="close" size={18} color={colors.textTertiary} />
      </Pressable>
    </View>
  );
}
