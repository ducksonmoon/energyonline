import { toColors } from "@/lib/colors";
import { totalStock } from "@/lib/derived";
import type { ProductWithRelations } from "@/lib/queries";

/** From this many pieces down a product counts as running out. */
export const LOW_STOCK = 3;

/** What the panel's lists need of a product. */
export function toAdminProduct(p: ProductWithRelations) {
  return {
    id: p.id,
    name: p.name,
    categoryKey: p.category.key,
    catLabel: p.category.label,
    iconKey: p.category.iconKey,
    image: p.images[0]?.url ?? null,
    basePrice: p.basePrice,
    discountPrice: p.discountPrice,
    flashPrice: p.flashPrice,
    isNew: p.isNew,
    featured: p.featuredInHero,
    offRail: p.keptOffRail,
    colors: toColors(p),
    totalStock: totalStock(p.sizes),
  };
}

export type AdminProduct = ReturnType<typeof toAdminProduct>;

/** Stands for the photos and stock of a product that has no colors saved, where a color's id is expected. */
export const PLAIN = "plain";

/** A percentage off, on a price people would write: rounded to a thousand Toman, and always below the original. */
export function percentOff(basePrice: number, percent: number): number {
  const price = Math.round((basePrice * (100 - percent)) / 100 / 1000) * 1000;
  return price > 0 && price < basePrice ? price : Math.max(1, Math.round((basePrice * (100 - percent)) / 100));
}

const SIZE_SETS: Record<string, string[]> = {
  shoes: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
  socks: ["35-38", "39-41", "42-44", "فری سایز"],
};
const ONE_SIZE = ["bag", "backpack", "accessories", "watch", "glasses", "perfume", "gift"];

/** The sizes offered as buttons for a category. */
export function commonSizes(iconKey: string): string[] {
  if (ONE_SIZE.includes(iconKey)) return ["فری سایز"];
  return SIZE_SETS[iconKey] ?? ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
}
