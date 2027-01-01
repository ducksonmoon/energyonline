import { colorPhotos, shownColor, toColors } from "@/lib/colors";
import { formatNumber, formatToman } from "@/lib/format";
import { totalStock, isOffer, isFlashPrice, discountPct, effectivePrice } from "@/lib/derived";
import type { ProductWithRelations } from "@/lib/queries";
import { mergeSizes } from "@/lib/sizes";

/** What the shop's pages need of a product, computed on the server so only this reaches the browser. */
export function toProductVM(p: ProductWithRelations, flashActive = false) {
  const offer = isOffer(p, flashActive);
  const price = effectivePrice(p, flashActive);
  const colors = toColors(p);

  return {
    id: p.id,
    name: p.name,
    description: p.description.trim(),
    categoryKey: p.category.key,
    catLabel: p.category.label,
    iconKey: p.category.iconKey,
    isNew: p.isNew,
    featured: p.featuredInHero,
    offRail: p.keptOffRail,
    isOffer: offer,
    isFlash: isFlashPrice(p, flashActive),
    discountPct: discountPct(p, flashActive),
    price,
    priceFa: formatToman(price),
    originalPriceFa: offer ? formatNumber(p.basePrice) : null,
    totalStock: totalStock(p.sizes),
    /** The photo of the color that is shown when nothing was chosen. */
    image: (colorPhotos(colors, shownColor(colors)).photos[0] ?? null) as string | null,
    images: p.images.map((i) => i.url),
    /** In any color; what is left of one color is in `colors`. */
    sizes: mergeSizes(colors.map((c) => c.sizes)),
    colors,
  };
}

export type ProductVM = ReturnType<typeof toProductVM>;
