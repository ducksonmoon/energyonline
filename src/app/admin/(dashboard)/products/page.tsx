import { ProductsList, type ProductFilter } from "@/components/admin/ProductsList";
import { toAdminProduct } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { getProductsWithRelations } from "@/lib/queries";

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const [{ show }, products] = await Promise.all([searchParams, getProductsWithRelations()]);
  // Keyed, so that a link to another filter opens with that filter.
  return <ProductsList key={String(show)} products={products.map(toAdminProduct)} initialFilter={show as ProductFilter} />;
}
