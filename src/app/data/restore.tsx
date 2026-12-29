import { useRouter } from "expo-router";
import { RestoreView } from "@/features/data-management/components/restore-view";

export default function RestoreScreen() {
  const router = useRouter();

  return <RestoreView onBack={() => router.back()} onRestored={() => router.dismissAll()} />;
}
