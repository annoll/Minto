import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";

type PickerRowProps = {
  label: string;
  value: string;
  onPress: () => void;
  /** Grays the value, for a choice that isn't made. */
  isEmpty?: boolean;
};

/** A "label … value" line that opens a list of choices. */
export function PickerRow({ label, value, onPress, isEmpty = false }: PickerRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      className="min-h-12 flex-row items-center gap-3 active:opacity-60"
    >
      <Text className="text-sm text-text-secondary">{label}</Text>
      <View className="flex-1 flex-row items-center justify-end gap-1">
        <Text
          numberOfLines={1}
          className={[
            "shrink text-sm font-semibold",
            isEmpty ? "text-text-tertiary" : "text-text-primary",
          ].join(" ")}
        >
          {value}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}
