import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getCategories, getProductById, getRailPicks } from "@/lib/queries";

export default async function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  await requireAdmin();
  const { from } = await searchParams;
  const [categories, source, railPicks] = await Promise.all([
    getCategories(),
    typeof from === "string" ? getProductById(from) : null,
    getRailPicks(),
  ]);

  // "کپی" — name, category, description, price and size labels repeat across
  // a batch of otherwise-identical stock (same tee, several units), so a
  // duplicate carries those over. Never stock (a new batch's real counts) or
  // photos (would otherwise share the original's storage files).
  return (
    <ProductForm
      categories={categories}
      railPicks={railPicks}
      copiedFrom={source?.name}
      initial={
        source && {
          name: source.name,
          categoryId: source.categoryId,
          description: source.description,
          basePrice: source.basePrice,
          discountPrice: source.discountPrice,
          flashPrice: source.flashPrice,
          isNew: source.isNew,
          featuredInHero: false,
          sizes: source.sizes.map(({ size }) => ({ size, stock: 0, was: null })),
          photos: [],
        }
      }
    />
  );
}
