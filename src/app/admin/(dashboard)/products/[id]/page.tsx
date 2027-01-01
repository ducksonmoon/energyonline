import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { PLAIN } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { byColor } from "@/lib/colors";
import { getCategories, getProductById, getRailPicks } from "@/lib/queries";

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [categories, product, railPicks] = await Promise.all([getCategories(), getProductById(id), getRailPicks(id)]);
  if (!product) notFound();

  const { name, categoryId, description, basePrice, discountPrice, flashPrice, isNew } = product;
  return (
    <ProductForm
      productId={id}
      categories={categories}
      railPicks={railPicks}
      initial={{
        name,
        categoryId,
        description,
        basePrice,
        discountPrice,
        flashPrice,
        isNew,
        rail: product.keptOffRail ? "off" : product.featuredInHero ? "on" : "auto",
        colors: byColor(product).map(({ id, name, hex, sizes, images }) => ({
          key: id ?? PLAIN,
          from: id ?? PLAIN,
          name,
          hex,
          sizes: sizes.map(({ size, stock }) => ({ size, stock, was: stock })),
          photos: images.map(({ id, url }) => ({ id, url })),
        })),
      }}
    />
  );
}
