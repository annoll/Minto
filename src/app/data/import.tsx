import { useRouter } from "expo-router";
import { ImportView } from "@/features/data-management/components/import-view";

export default function ImportScreen() {
  const router = useRouter();

  return <ImportView onBack={() => router.back()} onImported={() => router.back()} />;
}
