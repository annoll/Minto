import { useRouter } from "expo-router";
import { DeleteDataView } from "@/features/data-management/components/delete-data-view";

export default function DeleteDataScreen() {
  const router = useRouter();

  return <DeleteDataView onBack={() => router.back()} onDeleted={() => router.dismissAll()} />;
}
