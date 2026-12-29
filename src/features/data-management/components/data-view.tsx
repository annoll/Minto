import { useState } from "react";
import { MenuRow } from "@/components/ui/menu-row";
import { BackupSheet } from "./backup-sheet";
import { DataScreen } from "./data-screen";
import { Notice, Section } from "./parts";

type DataViewProps = {
  onBack: () => void;
  onRestore: () => void;
  onImport: () => void;
  onExport: () => void;
  onDelete: () => void;
};

export function DataView({ onBack, onRestore, onImport, onExport, onDelete }: DataViewProps) {
  const [isBackingUp, setIsBackingUp] = useState(false);

  return (
    <DataScreen title="Data & backup" onBack={onBack}>
      <Notice icon="phone-portrait-outline">
        Your data is stored only on this phone. Back it up now and then.
      </Notice>

      <Section title="Backup">
        <MenuRow
          label="Back up"
          description="Save a copy of all your data"
          icon="cloud-upload-outline"
          onPress={() => setIsBackingUp(true)}
        />
        <MenuRow
          label="Restore"
          description="Replace your data with a backup"
          icon="cloud-download-outline"
          onPress={onRestore}
        />
      </Section>

      <Section title="Spreadsheet (CSV)">
        <MenuRow
          label="Import transactions"
          description="Add transactions from a CSV file"
          icon="download-outline"
          onPress={onImport}
        />
        <MenuRow
          label="Export transactions"
          description="Save your history as a CSV file"
          icon="share-outline"
          onPress={onExport}
        />
      </Section>

      <Section title="Danger zone">
        <MenuRow
          label="Delete all data"
          description="Permanently remove your records"
          icon="trash-outline"
          danger
          onPress={onDelete}
        />
      </Section>

      <BackupSheet visible={isBackingUp} onClose={() => setIsBackingUp(false)} />
    </DataScreen>
  );
}
