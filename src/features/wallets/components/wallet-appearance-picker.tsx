import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Divider, SegmentedControl, Text, type SegmentedOption } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { WALLET_COLORS, WALLET_ICONS } from "@/features/wallets/data/wallet-appearance";
import { WALLET_BRANDS, getWalletBrand } from "@/features/wallets/data/wallet-brands";
import type { FormAppearance } from "@/features/wallets/utils/wallet-form-schema";
import { WalletBrandLogo } from "./wallet-brand-logo";

const APPEARANCE_OPTIONS: SegmentedOption<FormAppearance>[] = [
  { value: "icon", label: "Icon" },
  { value: "logo", label: "Logo" },
];

type WalletAppearancePickerProps = {
  appearance: FormAppearance;
  onAppearanceChange: (appearance: FormAppearance) => void;
  color: string;
  icon: string;
  brand: string | null;
  onColorChange: (color: string) => void;
  onIconChange: (icon: string) => void;
  onBrandChange: (brand: string) => void;
  brandError?: string;
};

const SWATCH = 30;
const SWATCH_RING = 36;
const LOGO_TILE = 48;
const LOGO_RING = 54;
const LOGO_COLUMNS = 5;

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

const BRAND_ROWS = Array.from(
  { length: Math.ceil(WALLET_BRANDS.length / LOGO_COLUMNS) },
  (_, row) => WALLET_BRANDS.slice(row * LOGO_COLUMNS, (row + 1) * LOGO_COLUMNS),
);

export function WalletAppearancePicker({
  appearance,
  onAppearanceChange,
  color,
  icon,
  brand,
  onColorChange,
  onIconChange,
  onBrandChange,
  brandError,
}: WalletAppearancePickerProps) {
  const { colors } = useTheme();
  const selectedBrand = getWalletBrand(brand);

  return (
    <View className="gap-5">
      <View className="gap-3">
        <Text className={LABEL_CLASS}>Card style</Text>

        <SegmentedControl
          accessibilityLabel="Card style"
          options={APPEARANCE_OPTIONS}
          value={appearance}
          onChange={onAppearanceChange}
        />
      </View>

      {appearance === "icon" ? (
        <>
          <View className="gap-3">
            <Text className={LABEL_CLASS}>Color</Text>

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
            <Text className={LABEL_CLASS}>Icon</Text>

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
        </>
      ) : (
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className={LABEL_CLASS}>Logo</Text>

            {selectedBrand ? (
              <Text className="text-sm text-text-secondary">{selectedBrand.label}</Text>
            ) : null}
          </View>

          <View className="gap-2">
            {BRAND_ROWS.map((row, rowIndex) => (
              <View key={rowIndex} className="flex-row justify-between">
                {row.map((option) => {
                  const isSelected = option.value === brand;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => onBrandChange(option.value)}
                      accessibilityRole="radio"
                      accessibilityLabel={option.label}
                      accessibilityState={{ selected: isSelected }}
                      style={{
                        width: LOGO_RING,
                        height: LOGO_RING,
                        borderRadius: 16,
                        borderWidth: 2,
                        borderColor: isSelected ? colors.primaryText : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <WalletBrandLogo brand={option.value} size={LOGO_TILE} radius={12} />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {brandError ? (
            <Text className="text-xs text-expense">{brandError}</Text>
          ) : (
            <Text className="text-xs text-text-tertiary">
              The card uses the brand's color.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
