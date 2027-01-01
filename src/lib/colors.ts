import { totalStock } from "@/lib/derived";
import type { ProductWithRelations } from "@/lib/queries";
import { mySizesInStock } from "@/lib/shop";
import { sizeLabel } from "@/lib/sizes";

/** Offered by name in the product form, so that one color does not end up under two names. */
export const COLORS = [
  { name: "مشکی", hex: "#1b1a18" },
  { name: "سفید", hex: "#ffffff" },
  { name: "کرم", hex: "#efe5d0" },
  { name: "بژ", hex: "#d3bd9a" },
  { name: "طوسی", hex: "#a3a3a0" },
  { name: "نوک‌مدادی", hex: "#4b4d50" },
  { name: "سرمه‌ای", hex: "#1f2b47" },
  { name: "آبی", hex: "#2e6db4" },
  { name: "آبی روشن", hex: "#a3c8e8" },
  { name: "سبز", hex: "#2f7f52" },
  { name: "زیتونی", hex: "#62653f" },
  { name: "زرد", hex: "#f0c22e" },
  { name: "نارنجی", hex: "#e37a2e" },
  { name: "قرمز", hex: "#c3333b" },
  { name: "زرشکی", hex: "#6d1f2c" },
  { name: "صورتی", hex: "#eca9bd" },
  { name: "بنفش", hex: "#6f4c9a" },
  { name: "قهوه‌ای", hex: "#6a4632" },
];

/**
 * A product's photos and sizes, color by color. One that comes in a single
 * color has no colors saved, and is one group without a name here.
 */
export function byColor(p: Pick<ProductWithRelations, "colors" | "sizes" | "images">) {
  const colors = p.colors.length > 0 ? p.colors : [{ id: null, name: "", hex: null }];
  return colors.map(({ id, name, hex }) => ({
    id,
    name,
    hex,
    sizes: p.sizes.filter((s) => s.colorId === id),
    images: p.images.filter((i) => i.colorId === id),
  }));
}

/** What the browser needs of them. Always at least one. */
export function toColors(p: Pick<ProductWithRelations, "colors" | "sizes" | "images">) {
  return byColor(p).map(({ sizes, images, ...color }) => ({
    ...color,
    images: images.map((i) => i.url),
    sizes: sizes.map(({ size, stock }) => ({ size, stock })),
    totalStock: totalStock(sizes),
  }));
}

export type ProductColor = ReturnType<typeof toColors>[number];

/** Single letters are part of too many words to mean a color. */
const isNamed = (name: string, search: string) =>
  search
    .toLowerCase()
    .split(/\s+/)
    .some((word) => word.length > 1 && name.toLowerCase().includes(word));

/**
 * The color a product is shown in: the one searched for, else the first that is
 * in stock in the shopper's size, else the first in stock. The order is the one
 * given in the panel.
 */
export function shownColor<T extends Pick<ProductColor, "name" | "sizes" | "totalStock">>(
  colors: T[],
  mySizes: string[] = [],
  search = ""
): T {
  const named = colors.filter((c) => isNamed(c.name, search));
  const from = named.length > 0 ? named : colors;
  return (
    from.find((c) => mySizesInStock(c, mySizes).length > 0) ?? from.find((c) => c.totalStock > 0) ?? from[0]
  );
}

/** The color's photos. While it has none the shop shows another color's, and says whose: `of`. */
export function colorPhotos(
  colors: ProductColor[],
  color: ProductColor
): { photos: string[]; of: string | null } {
  if (color.images.length > 0) return { photos: color.images, of: null };
  const other = colors.find((c) => c.images.length > 0);
  return { photos: other?.images ?? [], of: other?.name ?? null };
}

/** What sets one piece of a product apart: "قرمز، سایز M", or only the size. */
export function pieceLabel(colorName: string | null | undefined, size: string): string {
  return [colorName, sizeLabel(size)].filter(Boolean).join("، ");
}
