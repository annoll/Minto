import type { ComponentProps } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Href } from "expo-router";
import { ScreenHeader } from "@/components/layout/screen-header";
import { MenuRow } from "@/components/ui/menu-row";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { DataSection } from "@/features/data-management/components/data-section";
import { useTheme } from "@/theme/theme-provider";
import { AboutCard } from "./about-card";
import { AccentSelector } from "./accent-selector";
import { AppearanceSelector } from "./appearance-selector";
import { ExpandableRow } from "./expandable-row";
import { NameRow } from "./name-row";

const MANAGE_LINKS = [
  { href: "/budgets", label: "Budgets", icon: "pie-chart-outline" },
  { href: "/goals", label: "Goals", icon: "flag-outline" },
  { href: "/installments", label: "Installments", icon: "card-outline" },
  { href: "/refunds", label: "Refunds", icon: "arrow-undo-outline" },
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

/** The user's name, appearance, what they manage, their data, then about Minto. */
export function SettingsView({ onBack, onOpen }: SettingsViewProps) {
  const insets = useSafeAreaInsets();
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
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Settings" onBack={onBack} />

      <View className="rounded-3xl bg-surface px-3">
        <NameRow />
      </View>

      <Section title="Appearance">
        <AppearanceSelector />
        <AccentSelector />
      </Section>

      <View className="rounded-3xl bg-surface px-3">
        <ExpandableRow
          label="Manage"
          description="Budgets, goals, installments, refunds and categories"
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
      </View>

      <DataSection onOpen={onOpen} />

      <AboutCard />

      {/* Last on purpose, away from everyday settings. */}
      <MenuRow
        label="Delete all data"
        description="Permanently remove your records"
        icon="trash-outline"
        danger
        onPress={() => onOpen("/data/delete")}
      />
    </ScrollView>
  );
}
