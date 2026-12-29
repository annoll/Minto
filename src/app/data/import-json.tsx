import { useRouter } from "expo-router";
import { ImportJsonView } from "@/features/data-management/components/import-json-view";

export default function ImportJsonScreen() {
  const router = useRouter();

  return <ImportJsonView onBack={() => router.back()} onRestored={() => router.dismissAll()} />;
}
