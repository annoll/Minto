import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { Divider } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { WALLET_COLORS, WALLET_ICONS } from "@/features/wallets/data/wallet-appearance";

type WalletAppearancePickerProps = {
  color: string;
  icon: string;
  onColorChange: (color: string) => void;
  onIconChange: (icon: string) => void;
};

const SWATCH = 30;
const SWATCH_RING = 36;

export function WalletAppearancePicker({
  color,
  icon,
  onColorChange,
  onIconChange,
}: WalletAppearancePickerProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-5">
      <View className="gap-3">
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Color
        </Text>

        <View className="flex-row justify-between">
          {WALLET_COLORS.map((option) => {
            const isSelected = option.value === color;

            return (
              <Pressable
                key={option.value}
                onPress={() => onColorChange(option.value)}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: isSelected }}
                style={{
                  width: SWATCH_RING,
                  height: SWATCH_RING,
                  borderRadius: SWATCH_RING / 2,
                  borderWidth: 2,
                  borderColor: isSelected ? option.value : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: SWATCH,
                    height: SWATCH,
                    borderRadius: SWATCH / 2,
                    backgroundColor: option.value,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: isSelected ? 2 : 0,
                    borderColor: colors.surface,
                  }}
                >
                  {isSelected ? (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Divider />

      <View className="gap-3">
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Icon
        </Text>

        <View className="flex-row justify-between">
          {WALLET_ICONS.map((option) => {
            const isSelected = option.value === icon;

            return (
              <Pressable
                key={option.value}
                onPress={() => onIconChange(option.value)}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: isSelected }}
                style={{
                  width: SWATCH_RING,
                  height: SWATCH_RING,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isSelected ? color : colors.surfaceSecondary,
                }}
              >
                <Ionicons
                  name={option.value}
                  size={20}
                  color={isSelected ? "#FFFFFF" : colors.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
