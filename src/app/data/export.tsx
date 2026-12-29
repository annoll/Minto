import { useRouter } from "expo-router";
import { ExportView } from "@/features/data-management/components/export-view";

export default function ExportScreen() {
  const router = useRouter();

  return <ExportView onBack={() => router.back()} />;
}
