import { useRouter } from "expo-router";
import { CompletedView } from "@/features/installments/components/completed-view";

export default function CompletedInstallmentsScreen() {
  const router = useRouter();

  return (
    <CompletedView
      onBack={() => router.back()}
      onSelect={(id) => router.push({ pathname: "/installments/[id]", params: { id } })}
    />
  );
}
