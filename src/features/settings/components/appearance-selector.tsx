import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { useTheme } from "../../../theme/theme-provider";
import { APPEARANCE_OPTIONS } from "../data/appearance-options";

export function AppearanceSelector() {
  const { preference, setPreference, colors } = useTheme();

  return (
    <View className="mt-5 gap-3">
      {APPEARANCE_OPTIONS.map((option) => {
        const selected = preference === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() => setPreference(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className={`flex-row items-center rounded-2xl border p-4 ${
              selected
                ? "border-primary bg-primary-subtle"
                : "border-border bg-surface"
            }`}
          >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-background">
              <Ionicons
                name={option.icon}
                size={22}
                color={selected ? colors.primary : colors.textSecondary}
              />
            </View>

            <View className="ml-3 flex-1">
              <Text className="text-base font-semibold text-text-primary">
                {option.label}
              </Text>
              <Text className="mt-0.5 text-xs text-text-secondary">
                {option.description}
              </Text>
            </View>

            <View
              className={`h-5 w-5 items-center justify-center rounded-full border ${
                selected
                  ? "border-primary bg-primary"
                  : "border-border-strong"
              }`}
            >
              {selected && (
                <Ionicons
                  name="checkmark"
                  size={13}
                  color={colors.onPrimary}
                />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
