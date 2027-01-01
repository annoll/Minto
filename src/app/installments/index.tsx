import { useRouter } from "expo-router";
import { InstallmentsView } from "@/features/installments/components/installments-view";

export default function InstallmentsScreen() {
  const router = useRouter();

  return (
    <InstallmentsView
      onBack={() => router.back()}
      onAdd={() => router.push("/installments/create")}
      onOpenCompleted={() => router.push("/installments/completed")}
      onSelect={(id) => router.push({ pathname: "/installments/[id]", params: { id } })}
    />
  );
}
