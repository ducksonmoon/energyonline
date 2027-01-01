import { ProductsList, type ProductFilter } from "@/components/admin/ProductsList";
import { toAdminProduct } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { toProductVM } from "@/lib/productViewModel";
import { getProductsWithRelations } from "@/lib/queries";
import { pickRail } from "@/lib/shop";

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const [{ show }, products] = await Promise.all([searchParams, getProductsWithRelations()]);
  const onRail = new Set(pickRail(products.map((p) => toProductVM(p)), []).map((p) => p.id));
  return (
    // Keyed, so that a link to another filter opens with that filter.
    <ProductsList
      key={String(show)}
      products={products.map((p) => ({ ...toAdminProduct(p), onRail: onRail.has(p.id) }))}
      initialFilter={show as ProductFilter}
    />
  );
}
