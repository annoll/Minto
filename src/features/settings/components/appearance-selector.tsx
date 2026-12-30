import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SelectedBackground } from "@/components/ui/selected-background";
import { Text } from "@/components/ui/text";
import { useTheme } from "../../../theme/theme-provider";
import { APPEARANCE_OPTIONS } from "../data/appearance-options";

/** The theme choices side by side on one card, the chosen one tinted. */
export function AppearanceSelector() {
  const { preference, setPreference, colors } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Appearance"
      className="flex-row gap-2 rounded-3xl bg-surface p-2"
    >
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
              color={selected ? colors.primaryText : colors.textSecondary}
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
  );
}
