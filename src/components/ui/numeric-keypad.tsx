import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { View } from "react-native";
import { applyKeypadKey, type KeypadKey } from "../../lib/utils/keypad-input";
import { useTheme } from "../../theme/theme-provider";
import { PressableScale } from "./pressable-scale";
import { Text } from "./text";

const ROWS: readonly (readonly KeypadKey[])[] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "backspace"],
];

type NumericKeypadProps = {
  /** The same text a `MoneyInput` holds. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Use "background" when the keypad sits on a surface-colored card. */
  tone?: "surface" | "background";
};

function tick() {
  // Not every device can vibrate, and that's fine.
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/**
 * An on-screen keypad for money amounts. Pair it with a `MoneyInput` that has
 * `showSoftInputOnFocus={false}`, so the system keyboard stays closed.
 */
export function NumericKeypad({
  value,
  onChange,
  disabled = false,
  tone = "surface",
}: NumericKeypadProps) {
  const { colors } = useTheme();

  function press(key: KeypadKey) {
    tick();
    onChange(applyKeypadKey(value, key));
  }

  return (
    <View className="gap-2" style={disabled ? { opacity: 0.5 } : undefined}>
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((key) => {
            const isBackspace = key === "backspace";
            // The point and backspace sit flat, so the digits stand out.
            const isDigit = !isBackspace && key !== ".";

            return (
              <PressableScale
                key={key}
                scaleTo={0.92}
                disabled={disabled}
                onPress={() => press(key)}
                onLongPress={isBackspace ? () => press("clear") : undefined}
                accessibilityRole="button"
                accessibilityLabel={
                  isBackspace ? "Delete" : key === "." ? "Decimal point" : key
                }
                accessibilityHint={isBackspace ? "Hold to clear the amount" : undefined}
                accessibilityState={{ disabled }}
                className={[
                  "h-12 flex-1 items-center justify-center rounded-2xl",
                  !isDigit
                    ? "bg-transparent"
                    : tone === "background"
                      ? "bg-background"
                      : "bg-surface",
                ].join(" ")}
              >
                {isBackspace ? (
                  <Ionicons name="backspace-outline" size={24} color={colors.textPrimary} />
                ) : (
                  <Text className="text-2xl font-medium text-text-primary">{key}</Text>
                )}
              </PressableScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}
