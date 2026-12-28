import { DiscountsForm } from "@/components/admin/DiscountsForm";
import { toAdminProduct } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { getProductsWithRelations, getStoreSettings } from "@/lib/queries";

export default async function AdminDiscountsPage() {
  await requireAdmin();
  const [products, { showCountdown, discountEndsAt }] = await Promise.all([getProductsWithRelations(), getStoreSettings()]);
  return <DiscountsForm products={products.map(toAdminProduct)} countdown={{ showCountdown, discountEndsAt }} />;
}
