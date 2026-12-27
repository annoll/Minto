import { useRouter } from "expo-router";
import { WardrobeView } from "@/features/mascot/components/wardrobe-view";

export default function WardrobeScreen() {
  const router = useRouter();

  return <WardrobeView onBack={() => router.back()} />;
}
