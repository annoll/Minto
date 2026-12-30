import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { Text } from "./text";
import { Button } from "./button";

type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** An Ionicons name, shown in the circle instead of the default mark. */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** Less space around it, for a section that shares the screen. */
  compact?: boolean;
  /** A gray icon with no circle behind it. */
  plain?: boolean;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  compact = false,
  plain = false,
}: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View
      className={["items-center justify-center px-6", compact ? "py-2" : "py-10"].join(" ")}
    >
      <View
        className={[
          "items-center justify-center rounded-full",
          plain ? "" : "bg-primary-subtle",
          compact ? "mb-3 h-12 w-12" : "mb-4 h-16 w-16",
        ].join(" ")}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={plain ? (compact ? 32 : 48) : compact ? 22 : 28}
            color={plain ? colors.textTertiary : colors.primaryText}
          />
        ) : (
          <Text className="text-2xl text-primary-text">✳</Text>
        )}
      </View>

      <Text className="text-center text-lg font-semibold text-text-primary">
        {title}
      </Text>

      {description ? (
        <Text className="mt-2 max-w-xs text-center text-sm leading-5 text-text-secondary">
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <View className="mt-5">
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
