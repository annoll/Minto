import { useRouter } from "expo-router";
import { DataView } from "@/features/data-management/components/data-view";

export default function DataScreen() {
  const router = useRouter();

  return (
    <DataView
      onBack={() => router.back()}
      onImportOther={() => router.push("/data/import")}
      onImportJson={() => router.push("/data/import-json")}
      onExportCsv={() => router.push("/data/export")}
      onRestoreCsv={() => router.push("/data/restore-csv")}
      onDelete={() => router.push("/data/delete")}
    />
  );
}
