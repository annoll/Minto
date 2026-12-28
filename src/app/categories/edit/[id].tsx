import { useLocalSearchParams, useRouter } from "expo-router";
import { CategoryForm } from "@/features/categories/components/category-form";

export default function EditCategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return <CategoryForm categoryId={id} onClose={() => router.back()} />;
}
