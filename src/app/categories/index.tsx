import { useRouter } from "expo-router";
import { CategoriesView } from "@/features/categories/components/categories-view";

export default function CategoriesScreen() {
  const router = useRouter();

  return (
    <CategoriesView
      onBack={() => router.back()}
      onAdd={(type) => router.push({ pathname: "/categories/create", params: { type } })}
      onSelect={(id) => router.push({ pathname: "/categories/edit/[id]", params: { id } })}
    />
  );
}
