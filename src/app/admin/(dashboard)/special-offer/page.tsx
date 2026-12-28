import { SpecialDayForm } from "@/components/admin/SpecialDayForm";
import { toAdminProduct } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { getProductsWithRelations, getStoreSettings } from "@/lib/queries";

export default async function AdminSpecialDayPage() {
  await requireAdmin();
  const [products, settings] = await Promise.all([getProductsWithRelations(), getStoreSettings()]);
  const { flashSaleEnabled, flashSaleEndsAt, flashSaleTitle, flashSaleSubtitle, flashSaleBannerText } = settings;
  return (
    <SpecialDayForm
      products={products.map(toAdminProduct)}
      campaign={{ flashSaleEnabled, flashSaleEndsAt, flashSaleTitle, flashSaleSubtitle, flashSaleBannerText }}
    />
  );
}
