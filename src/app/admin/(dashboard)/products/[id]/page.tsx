import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getCategories, getProductById, getRailPicks } from "@/lib/queries";

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [categories, product, railPicks] = await Promise.all([getCategories(), getProductById(id), getRailPicks(id)]);
  if (!product) notFound();

  const { name, categoryId, description, basePrice, discountPrice, flashPrice, isNew, featuredInHero } = product;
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
        featuredInHero,
        sizes: product.sizes.map(({ size, stock }) => ({ size, stock, was: stock })),
        photos: product.images.map(({ id, url }) => ({ id, url })),
      }}
    />
  );
}
