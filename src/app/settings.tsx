import { ScrollView, View } from "react-native";
import { Text } from "@/components/ui/text";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../components/layout/screen-header";
import { AppearanceSelector } from "../features/settings/components/appearance-selector";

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
