import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** "large" is for the main tab screens, "hero" for a title on its own. */
  size?: "default" | "large" | "hero";
};

const SIZES = { default: "text-xl", large: "text-3xl", hero: "text-4xl" };

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  size = "default",
}: ScreenHeaderProps) {
  const { colors } = useTheme();

  return (
    <View className="flex-row items-center gap-3">
      {onBack && (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-11 w-11 items-center justify-center rounded-full bg-surface"
        >
          <Ionicons
            name="arrow-back"
            size={21}
            color={colors.textPrimary}
          />
        </Pressable>
      )}

      <View className="flex-1">
        <Text
          className={[
            "font-bold text-text-primary",
            SIZES[size],
          ].join(" ")}
        >
          {title}
        </Text>

        {subtitle && (
          <Text className="mt-1 text-sm text-text-secondary">
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}
