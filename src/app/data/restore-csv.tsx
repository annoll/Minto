import { useRouter } from "expo-router";
import { RestoreCsvView } from "@/features/data-management/components/restore-csv-view";

export default function RestoreCsvScreen() {
  const router = useRouter();

  return <RestoreCsvView onBack={() => router.back()} onRestored={() => router.back()} />;
}
