import { ScrollView, View } from "react-native";
import { MenuRow } from "@/components/ui/menu-row";
import { Text } from "@/components/ui/text";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../components/layout/screen-header";
import { AppearanceSelector } from "../features/settings/components/appearance-selector";

const LINKS = [
  { href: "/budgets", label: "Budgets", icon: "pie-chart-outline" },
  { href: "/goals", label: "Goals", icon: "flag-outline" },
  { href: "/categories", label: "Categories", icon: "pricetags-outline" },
  { href: "/data", label: "Data & backup", icon: "server-outline" },
] as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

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
          <MenuRow
            key={link.href}
            label={link.label}
            icon={link.icon}
            onPress={() => router.push(link.href)}
          />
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
