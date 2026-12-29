import { useRouter } from "expo-router";
import { SettingsView } from "@/features/settings/components/settings-view";

export default function SettingsScreen() {
  const router = useRouter();

  return <SettingsView onBack={() => router.back()} onOpen={(href) => router.push(href)} />;
}
