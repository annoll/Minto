import type { ComponentProps } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Href } from "expo-router";
import { ScreenHeader } from "@/components/layout/screen-header";
import { FadeDivider } from "@/components/ui/fade-divider";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { AppearanceSelector } from "./appearance-selector";
import { ExpandableRow } from "./expandable-row";
import { SettingsRow } from "./settings-row";

const MANAGE_LINKS = [
  { href: "/budgets", label: "Budgets", icon: "pie-chart-outline" },
  { href: "/goals", label: "Goals", icon: "flag-outline" },
  { href: "/categories", label: "Categories", icon: "pricetags-outline" },
] as const;

/** One of the screens listed under Manage. */
function ManageLink({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-12 flex-row items-center gap-3"
    >
      {/* As wide as the icon box above, so the names line up. */}
      <View className="w-10 items-center">
        <Ionicons name={icon} size={18} color={colors.textSecondary} />
      </View>
      <Text className="flex-1 text-base text-text-primary">{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </PressableScale>
  );
}

type SettingsViewProps = {
  onBack: () => void;
  onOpen: (href: Href) => void;
};

/** Appearance, then what the user manages, then their data. */
export function SettingsView({ onBack, onOpen }: SettingsViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 20,
        gap: 20,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Settings" onBack={onBack} />

      <AppearanceSelector />

      <View>
        <ExpandableRow
          label="Manage"
          description="Budgets, goals and categories"
          icon="options-outline"
        >
          {MANAGE_LINKS.map((link) => (
            <ManageLink
              key={link.href}
              label={link.label}
              icon={link.icon}
              onPress={() => onOpen(link.href)}
            />
          ))}
        </ExpandableRow>

        <FadeDivider />

        <SettingsRow
          label="Data & backup"
          description="Import, export, back up or delete"
          icon="server-outline"
          onPress={() => onOpen("/data")}
          accessory={
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          }
        />
      </View>
    </ScrollView>
  );
}
