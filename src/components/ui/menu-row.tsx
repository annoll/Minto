import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { PressableScale } from "./pressable-scale";
import { Text } from "./text";

type MenuRowProps = {
  label: string;
  description?: string;
  /** An Ionicons name. */
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  /** Red, for an action that destroys data. */
  danger?: boolean;
};

/** A row that opens a screen or an action, such as the ones in Settings. */
export function MenuRow({ label, description, icon, onPress, danger = false }: MenuRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={description}
      className="flex-row items-center gap-3 rounded-3xl bg-surface p-4"
    >
      <View
        className={[
          "h-10 w-10 items-center justify-center rounded-xl",
          danger ? "bg-surface-secondary" : "bg-primary-subtle",
        ].join(" ")}
      >
        <Ionicons name={icon} size={20} color={danger ? colors.expense : colors.primaryText} />
      </View>

      <View className="flex-1 gap-0.5">
        <Text
          className={[
            "text-base font-semibold",
            danger ? "text-expense" : "text-text-primary",
          ].join(" ")}
        >
          {label}
        </Text>
        {description ? (
          <Text className="text-xs text-text-secondary">{description}</Text>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </PressableScale>
  );
}
