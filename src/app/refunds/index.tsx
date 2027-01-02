import { useRouter } from "expo-router";
import { RefundsView } from "@/features/refunds/components/refunds-view";

export default function RefundsScreen() {
  const router = useRouter();

  return (
    <RefundsView
      onBack={() => router.back()}
      onAdd={() => router.push("/refunds/create")}
      onOpen={(id) => router.push({ pathname: "/refunds/edit/[id]", params: { id } })}
    />
  );
}
