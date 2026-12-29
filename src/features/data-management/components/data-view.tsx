import { useState } from "react";
import { View } from "react-native";
import { MenuRow } from "@/components/ui/menu-row";
import { Text } from "@/components/ui/text";
import { DataScreen } from "./data-screen";
import { ExportJsonSheet } from "./export-json-sheet";
import { Section } from "./parts";

const FORMATS = [
  {
    name: "JSON",
    text: "A full backup of everything in Minto, to restore it or move to another phone.",
  },
  {
    name: "CSV",
    text: "Transactions only, for Excel or Google Sheets. Minto can read its own back.",
  },
];

/** What each file type is for, so the right one gets picked. */
function FormatGuide() {
  return (
    <View className="gap-3 rounded-2xl bg-surface-secondary p-4">
      {FORMATS.map((format) => (
        <View key={format.name} accessible className="flex-row gap-3">
          <Text className="w-11 text-sm font-bold text-primary">{format.name}</Text>
          <Text className="flex-1 text-sm leading-5 text-text-primary">{format.text}</Text>
        </View>
      ))}
    </View>
  );
}

type DataViewProps = {
  onBack: () => void;
  onImportOther: () => void;
  onImportJson: () => void;
  onExportCsv: () => void;
  onRestoreCsv: () => void;
  onDelete: () => void;
};

export function DataView({
  onBack,
  onImportOther,
  onImportJson,
  onExportCsv,
  onRestoreCsv,
  onDelete,
}: DataViewProps) {
  const [isExportingJson, setIsExportingJson] = useState(false);

  return (
    <DataScreen title="Data & backup" onBack={onBack}>
      <Section title="Import from other apps">
        <MenuRow
          label="Import CSV file"
          description="From a bank, e-wallet or another app"
          icon="apps-outline"
          onPress={onImportOther}
        />
      </Section>

      <Section title="Manage your local backup">
        <FormatGuide />
        <MenuRow
          label="Export JSON"
          description="Save a full backup"
          icon="archive-outline"
          onPress={() => setIsExportingJson(true)}
        />
        <MenuRow
          label="Import JSON"
          description="Replace your data with a backup"
          icon="refresh-outline"
          onPress={onImportJson}
        />
        <MenuRow
          label="Export CSV"
          description="Save transactions as a spreadsheet"
          icon="document-text-outline"
          onPress={onExportCsv}
        />
        <MenuRow
          label="Restore Minto CSV"
          description="Add back transactions you exported"
          icon="return-down-back-outline"
          onPress={onRestoreCsv}
        />
      </Section>

      <Section title="Delete all data">
        <MenuRow
          label="Delete all data"
          description="Permanently remove your records"
          icon="trash-outline"
          danger
          onPress={onDelete}
        />
      </Section>

      <ExportJsonSheet
        visible={isExportingJson}
        onClose={() => setIsExportingJson(false)}
      />
    </DataScreen>
  );
}
