import { useRouter } from "expo-router";
import { DataView } from "@/features/data-management/components/data-view";

export default function DataScreen() {
  const router = useRouter();

  return (
    <DataView
      onBack={() => router.back()}
      onRestore={() => router.push("/data/restore")}
      onImport={() => router.push("/data/import")}
      onExport={() => router.push("/data/export")}
      onDelete={() => router.push("/data/delete")}
    />
  );
}
