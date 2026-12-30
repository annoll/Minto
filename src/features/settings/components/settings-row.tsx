import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";

type SettingsRowProps = {
  label: string;
  description: string;
  /** An Ionicons name. */
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  /** On the right, showing what a tap does. */
  accessory: ReactNode;
  /** Set for a row that opens and closes. */
  expanded?: boolean;
};

/** A flat row of the settings list. */
export function SettingsRow({
  label,
  description,
  icon,
  onPress,
  accessory,
  expanded,
}: SettingsRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      className="min-h-16 flex-row items-center gap-3 py-3"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle">
        <Ionicons name={icon} size={20} color={colors.primaryText} />
      </View>

      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-text-primary">{label}</Text>
        <Text className="text-xs text-text-secondary">{description}</Text>
      </View>

      {accessory}
    </PressableScale>
  );
}
