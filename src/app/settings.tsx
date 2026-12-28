import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../components/layout/screen-header";
import { AppearanceSelector } from "../features/settings/components/appearance-selector";
import { useTheme } from "../theme/theme-provider";

const LINKS = [
  { href: "/budgets", label: "Budgets", icon: "pie-chart-outline" },
  { href: "/goals", label: "Goals", icon: "flag-outline" },
  { href: "/categories", label: "Categories", icon: "pricetags-outline" },
] as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 20,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Settings"
        onBack={() => router.back()}
      />

      <View className="mt-8 gap-3">
        {LINKS.map((link) => (
          <PressableScale
            key={link.href}
            onPress={() => router.push(link.href)}
            accessibilityRole="button"
            className="flex-row items-center gap-3 rounded-2xl bg-surface p-4"
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle">
              <Ionicons name={link.icon} size={20} color={colors.primary} />
            </View>
            <Text className="flex-1 text-base font-semibold text-text-primary">
              {link.label}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </PressableScale>
        ))}
      </View>

      <View className="mt-8">
        <Text className="text-lg font-semibold text-text-primary">
          Appearance
        </Text>
        <Text className="mt-1 text-sm text-text-secondary">
          Customize how Minto looks on your device.
        </Text>

        <View className="mt-4">
          <AppearanceSelector />
        </View>
      </View>
    </ScrollView>
  );
}
