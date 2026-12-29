import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SelectedBackground } from "@/components/ui/selected-background";
import { Text } from "@/components/ui/text";
import { useTheme } from "../../../theme/theme-provider";
import { APPEARANCE_OPTIONS } from "../data/appearance-options";

/** The theme choices side by side, the chosen one tinted. */
export function AppearanceSelector() {
  const { preference, setPreference, colors } = useTheme();
  const chosen = APPEARANCE_OPTIONS.find((option) => option.value === preference);

  return (
    <View className="gap-2">
      <View accessibilityRole="radiogroup" className="flex-row gap-2">
        {APPEARANCE_OPTIONS.map((option) => {
          const selected = option.value === preference;

          return (
            <PressableScale
              key={option.value}
              onPress={() => setPreference(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={option.label}
              accessibilityHint={option.description}
              className="flex-1 items-center gap-1.5 rounded-2xl py-3"
            >
              {selected ? <SelectedBackground /> : null}
              <Ionicons
                name={option.icon}
                size={22}
                color={selected ? colors.primary : colors.textSecondary}
              />
              <Text
                className={`text-sm ${selected ? "font-semibold text-text-primary" : "text-text-secondary"}`}
              >
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <Text className="text-center text-xs text-text-tertiary">{chosen?.description}</Text>
    </View>
  );
}
