import { useEffect, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useSharedValue, withTiming } from "react-native-reanimated";
import { PressableScale, Text } from "@/components/ui";
import { useFadeStyle, useSlideStyle } from "@/theme/reanimated-animations";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import type { Category } from "../types";

type SubcategoryPickerProps = {
  /** Every subcategory of the entry type, whatever its category. */
  subcategories: Category[];
  /** The chosen category. */
  category: Category | undefined;
  value: string | null;
  onChange: (id: string | null) => void;
};

/** Fades its content in while it drops into place from under the row above. */
function Reveal({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  const fade = useFadeStyle(progress);
  const slide = useSlideStyle(progress, -10);

  useEffect(() => {
    progress.value = withTiming(1, getTimingConfig("moderate", "enter"));
  }, [progress]);

  return <Animated.View style={[fade, slide]}>{children}</Animated.View>;
}

/**
 * The chosen category's subcategories, under the category row. Picking one is
 * optional; a second tap takes it off.
 */
export function SubcategoryPicker({
  subcategories,
  category,
  value,
  onChange,
}: SubcategoryPickerProps) {
  const { colors } = useTheme();

  if (!subcategories.length) return null;

  const color = category?.color ?? colors.primary;
  const options = subcategories.filter((item) => item.parentCategoryId === category?.id);

  return (
    // Holds its room when empty, so picking a category doesn't move the screen.
    <View className="h-9">
      {/* Shown again, with its animation, for each category. */}
      <Reveal key={category?.id}>
        <ScrollView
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
                className="h-9 flex-row items-center gap-2 px-3.5"
                style={{
                  borderRadius: 18,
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
      </Reveal>
    </View>
  );
}
