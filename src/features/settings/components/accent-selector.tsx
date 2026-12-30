import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useTheme } from "../../../theme/theme-provider";
import { accentNames, accents, type AccentName } from "../../../theme/tokens/accents";

const PER_ROW = 3;
const ROWS: AccentName[][] = Array.from(
  { length: Math.ceil(accentNames.length / PER_ROW) },
  (_, row) => accentNames.slice(row * PER_ROW, (row + 1) * PER_ROW),
);

/** The accent colors as swatches, three to a row. */
export function AccentSelector() {
  const { mode, accent, setAccent } = useTheme();

  return (
    <View className="gap-3 rounded-3xl bg-surface p-3">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-sm text-text-secondary">Accent color</Text>
        <Text className="text-sm font-semibold text-text-primary">
          {accents[accent].label}
        </Text>
      </View>

      <View accessibilityRole="radiogroup" accessibilityLabel="Accent color" className="gap-2">
        {ROWS.map((row) => (
          <View key={row[0]} className="flex-row gap-2">
            {row.map((name) => {
              const colors = accents[name][mode];
              const selected = name === accent;

              return (
                <PressableScale
                  key={name}
                  onPress={() => setAccent(name)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={accents[name].label}
                  className="h-11 flex-1 items-center justify-center rounded-xl"
                  style={{ backgroundColor: colors.primary }}
                >
                  {selected ? (
                    <Ionicons name="checkmark" size={20} color={colors.onPrimary} />
                  ) : null}
                </PressableScale>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
