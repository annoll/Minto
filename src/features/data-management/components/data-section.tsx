import { useState, type ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import { MenuRow } from "@/components/ui/menu-row";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { ExportJsonSheet } from "./export-json-sheet";

type ActionTileProps = {
  label: string;
  /** An Ionicons name. */
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
};

/** One backup action: its icon and name on one line. */
function ActionTile({ label, icon, onPress }: ActionTileProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-14 flex-1 flex-row items-center gap-2 rounded-2xl bg-surface-secondary px-2.5 py-3"
    >
      <Ionicons name={icon} size={18} color={colors.primaryText} />
      <Text className="flex-1 text-sm font-semibold text-text-primary">{label}</Text>
    </PressableScale>
  );
}

/** Importing, backing up and deleting, as cards on the Settings screen. */
export function DataSection({ onOpen }: { onOpen: (href: Href) => void }) {
  const { colors } = useTheme();
  const [isExportingJson, setIsExportingJson] = useState(false);

  return (
    <View className="gap-5">
      <View className="rounded-3xl bg-surface p-4">
        <Section title="Import from other apps">
          <PressableScale
            onPress={() => onOpen("/data/import")}
            scaleTo={0.98}
            accessibilityRole="button"
            accessibilityLabel="Import CSV file"
            accessibilityHint="From a bank, e-wallet or another app"
            className="min-h-16 flex-row items-center gap-3 rounded-2xl bg-surface-secondary px-3 py-3"
          >
            <Ionicons name="apps-outline" size={20} color={colors.primaryText} />
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-semibold text-text-primary">Import CSV file</Text>
              <Text className="text-xs text-text-secondary">
                From a bank, e-wallet or another app
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </PressableScale>
        </Section>
      </View>

      <View className="rounded-3xl bg-surface p-4">
        <Section title="Local backup">
          <Text className="text-sm leading-5 text-text-secondary">
            Use <Text className="font-semibold text-text-primary">JSON</Text> to keep a full
            backup or move to a new phone. Use{" "}
            <Text className="font-semibold text-text-primary">CSV</Text> for your transactions
            only, to open in Excel or Google Sheets.
          </Text>

          <View className="gap-2">
            <View className="flex-row gap-2">
              <ActionTile
                label="Export JSON"
                icon="archive-outline"
                onPress={() => setIsExportingJson(true)}
              />
              <ActionTile
                label="Import JSON"
                icon="refresh-outline"
                onPress={() => onOpen("/data/import-json")}
              />
            </View>
            <View className="flex-row gap-2">
              <ActionTile
                label="Export CSV"
                icon="document-text-outline"
                onPress={() => onOpen("/data/export")}
              />
              <ActionTile
                label="Restore CSV"
                icon="return-down-back-outline"
                onPress={() => onOpen("/data/restore-csv")}
              />
            </View>
          </View>
        </Section>
      </View>

      <MenuRow
        label="Delete all data"
        description="Permanently remove your records"
        icon="trash-outline"
        danger
        onPress={() => onOpen("/data/delete")}
      />

      <ExportJsonSheet visible={isExportingJson} onClose={() => setIsExportingJson(false)} />
    </View>
  );
}
