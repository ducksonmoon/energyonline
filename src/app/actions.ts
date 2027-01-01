"use server";

import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/queries";
import { effectivePrice, isFlashSaleActive } from "@/lib/derived";
import type { LiveProducts } from "@/lib/cart";

/** Current price and stock of the products in a cart, for the re-check when it opens. */
export async function getLiveProducts(productIds: string[]): Promise<LiveProducts> {
  if (productIds.length === 0) return {};
  const [settings, products] = await Promise.all([
    getStoreSettings(),
    db.product.findMany({ where: { id: { in: productIds } }, include: { sizes: true } }),
  ]);
  const flashActive = isFlashSaleActive(settings);
  return Object.fromEntries(
    products.map((p) => [
      p.id,
      {
        price: effectivePrice(p, flashActive),
        stock: p.sizes.map(({ colorId, size, stock }) => ({ colorId, size, stock })),
      },
    ])
  );
}
