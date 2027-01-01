import { SellScreen } from "@/components/admin/SellScreen";
import { toAdminProduct } from "@/lib/adminProduct";
import { requireAdmin } from "@/lib/auth";
import { effectivePrice, isFlashSaleActive } from "@/lib/derived";
import { getCategories, getProductsWithRelations, getRecentSales, getStoreSettings, getTodaySales } from "@/lib/queries";
import { startOfDay } from "@/lib/jalali";

export default async function SellPage() {
  await requireAdmin();
  const [settings, categories, products, sales, today] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    getProductsWithRelations(),
    getRecentSales(8),
    getTodaySales(),
  ]);
  const flashActive = isFlashSaleActive(settings);
  const startOfToday = startOfDay();

  return (
    <SellScreen
      categories={categories.map((c) => ({ value: c.key, label: c.label }))}
      products={products.map((p) => ({ ...toAdminProduct(p), price: effectivePrice(p, flashActive) }))}
      sales={sales.map((s) => ({
        id: s.id,
        productId: s.productId,
        name: s.product.name,
        colorId: s.colorId,
        colorName: s.color?.name ?? s.colorName,
        size: s.size,
        price: s.price,
        at: s.createdAt,
        today: s.createdAt >= startOfToday,
      }))}
      today={today}
    />
  );
}
