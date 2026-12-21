import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
};

export function ScreenHeader({
  title,
  subtitle,
  onBack,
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
        <Text className="text-xl font-bold text-text-primary">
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
