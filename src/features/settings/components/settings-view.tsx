import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Href } from "expo-router";
import { ScreenHeader } from "@/components/layout/screen-header";
import { FadeDivider } from "@/components/ui/fade-divider";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { AppearanceSelector } from "./appearance-selector";
import { BudgetsPanel } from "./budgets-panel";
import { CategoriesPanel } from "./categories-panel";
import { ExpandableRow } from "./expandable-row";
import { GoalsPanel } from "./goals-panel";
import { SettingsRow } from "./settings-row";

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
    >
      {children}
    </Text>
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
        gap: 28,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Settings" onBack={onBack} />

      <View className="gap-3">
        <SectionLabel>Appearance</SectionLabel>
        <AppearanceSelector />
      </View>

      <View>
        <SectionLabel>Manage</SectionLabel>
        <ExpandableRow
          label="Budgets"
          description="Spending limits by category"
          icon="pie-chart-outline"
        >
          <BudgetsPanel
            onSelect={(categoryId) =>
              onOpen({ pathname: "/budgets/[categoryId]", params: { categoryId } })
            }
            onManage={() => onOpen("/budgets")}
          />
        </ExpandableRow>
        <FadeDivider />
        <ExpandableRow label="Goals" description="What you're saving for" icon="flag-outline">
          <GoalsPanel
            onSelect={(id) => onOpen({ pathname: "/goals/[id]", params: { id } })}
            onManage={() => onOpen("/goals")}
          />
        </ExpandableRow>
        <FadeDivider />
        <ExpandableRow
          label="Categories"
          description="How entries are grouped"
          icon="pricetags-outline"
        >
          <CategoriesPanel
            onSelect={(id) => onOpen({ pathname: "/categories/edit/[id]", params: { id } })}
            onManage={() => onOpen("/categories")}
          />
        </ExpandableRow>
      </View>

      <View>
        <SectionLabel>Data</SectionLabel>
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
