import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { PressableScale, Text } from "@/components/ui";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import type { Category } from "../types";

const CHIP_HEIGHT = 32;
/** Between the category row and the chips. */
const SPACE = 10;

type SubcategoryPickerProps = {
  /** Every subcategory of the entry type, whatever its category. */
  subcategories: Category[];
  /** The chosen category. */
  category: Category | undefined;
  value: string | null;
  onChange: (id: string | null) => void;
};

/**
 * The chosen category's subcategories. Put it right under the category row: it
 * takes no room until the category has some, then opens and pushes the row up.
 * Picking one is optional; a second tap takes it off.
 */
export function SubcategoryPicker({
  subcategories,
  category,
  value,
  onChange,
}: SubcategoryPickerProps) {
  const { colors } = useTheme();
  const isOpen = subcategories.some((item) => item.parentCategoryId === category?.id);
  // The last category that had any, so its chips stay while the row closes.
  const [shown, setShown] = useState(category);

  if (isOpen && category && category.id !== shown?.id) setShown(category);

  const color = shown?.color ?? colors.primary;
  const options = subcategories.filter((item) => item.parentCategoryId === shown?.id);

  // How far the row is open, and how far this category's chips have faded in.
  const open = useSharedValue(0);
  const fade = useSharedValue(0);
  const rowStyle = useAnimatedStyle(() => ({
    height: open.value * (CHIP_HEIGHT + SPACE),
    opacity: open.value,
  }));
  const chipsStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  useEffect(() => {
    open.value = withTiming(isOpen ? 1 : 0, getTimingConfig("moderate", "standard"));
  }, [isOpen, open]);

  useEffect(() => {
    fade.value = 0;
    fade.value = withTiming(1, getTimingConfig("moderate", "enter"));
  }, [shown?.id, fade]);

  return (
    <Animated.View
      style={[{ overflow: "hidden" }, rowStyle]}
      pointerEvents={isOpen ? "auto" : "none"}
      accessibilityElementsHidden={!isOpen}
      importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
    >
      <Animated.View style={[{ paddingTop: SPACE }, chipsStyle]}>
        <ScrollView
          // Starts from the first chip for each category.
          key={shown?.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Subcategory"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        >
          {options.map((option) => {
            const selected = option.id === value;

            return (
              <PressableScale
                key={option.id}
                onPress={() => onChange(selected ? null : option.id)}
                accessibilityRole="button"
                accessibilityLabel={option.name}
                accessibilityState={{ selected }}
                hitSlop={4}
                className="flex-row items-center gap-2 px-3.5"
                style={{
                  height: CHIP_HEIGHT,
                  borderRadius: CHIP_HEIGHT / 2,
                  // "26" adds transparency to the hex color.
                  backgroundColor: selected ? `${color}26` : colors.surface,
                }}
              >
                <View
                  style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }}
                />
                <Text
                  className={`text-sm ${selected ? "font-semibold text-text-primary" : "text-text-secondary"}`}
                >
                  {option.name}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}
