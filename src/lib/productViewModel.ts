import { formatNumber, formatToman } from "@/lib/format";
import { totalStock, isOffer, isFlashPrice, discountPct, effectivePrice } from "@/lib/derived";
import type { ProductWithRelations } from "@/lib/queries";

/** What the shop's pages need of a product, computed on the server so only this reaches the browser. */
export function toProductVM(p: ProductWithRelations, flashActive = false) {
  const offer = isOffer(p, flashActive);
  const price = effectivePrice(p, flashActive);

  return {
    id: p.id,
    name: p.name,
    description: p.description.trim(),
    categoryKey: p.category.key,
    catLabel: p.category.label,
    iconKey: p.category.iconKey,
    isNew: p.isNew,
    featured: p.featuredInHero,
    isOffer: offer,
    isFlash: isFlashPrice(p, flashActive),
    discountPct: discountPct(p, flashActive),
    price,
    priceFa: formatToman(price),
    originalPriceFa: offer ? formatNumber(p.basePrice) : null,
    totalStock: totalStock(p.sizes),
    image: (p.images[0]?.url ?? null) as string | null,
    images: p.images.map((i) => i.url),
    sizes: p.sizes.map(({ size, stock }) => ({ size, stock })),
  };
}

export type ProductVM = ReturnType<typeof toProductVM>;
