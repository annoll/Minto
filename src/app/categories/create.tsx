import { useLocalSearchParams, useRouter } from "expo-router";
import { CategoryForm } from "@/features/categories/components/category-form";

export default function CreateCategoryScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();

  return (
    <CategoryForm
      initialType={type === "income" ? "income" : "expense"}
      onClose={() => router.back()}
    />
  );
}
