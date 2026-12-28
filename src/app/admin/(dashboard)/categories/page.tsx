import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { requireAdmin } from "@/lib/auth";
import { getCategories, getProductsWithRelations } from "@/lib/queries";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const [categories, products] = await Promise.all([getCategories(), getProductsWithRelations()]);
  return (
    <CategoriesManager
      categories={categories.map(({ id, label, iconKey }) => {
        const own = products.filter((p) => p.categoryId === id);
        return {
          id,
          label,
          iconKey,
          count: own.length,
          image: own.find((p) => p.images.length > 0)?.images[0].url ?? null,
        };
      })}
    />
  );
}
