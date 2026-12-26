import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import type { SummaryCategory } from "../utils/summary";

const SIZE = 28;
const OVERLAP = 9;
const MAX_ICONS = 3;

/** Category icons stacked on each other, with "+2" for the ones left out. */
export function CategoryStack({ categories }: { categories: SummaryCategory[] }) {
  const { colors } = useTheme();
  const extra = categories.length - MAX_ICONS;
  const circle = {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    // A ring of the screen's color separates the circles.
    borderWidth: 2,
    borderColor: colors.background,
    // Solid under the tint, so the circle below doesn't show through.
    backgroundColor: colors.surface,
    overflow: "hidden" as const,
  };

  return (
    <View className="flex-row items-center">
      {categories.slice(0, MAX_ICONS).map((category, index) => {
        const color = category.color ?? colors.primary;

        return (
          <View key={category.name} style={[circle, { marginLeft: index ? -OVERLAP : 0 }]}>
            <View
              className="flex-1 items-center justify-center"
              // "26" adds transparency to the hex color.
              style={{ backgroundColor: `${color}26` }}
            >
              <Ionicons
                name={(category.icon ?? "grid") as ComponentProps<typeof Ionicons>["name"]}
                size={14}
                color={color}
              />
            </View>
          </View>
        );
      })}

      {extra > 0 ? (
        <View
          className="items-center justify-center"
          style={[circle, { marginLeft: -OVERLAP, backgroundColor: colors.surfaceSecondary }]}
        >
          <Text className="text-xs font-semibold text-text-secondary">+{extra}</Text>
        </View>
      ) : null}
    </View>
  );
}
