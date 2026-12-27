"use client";

import { ProductCard } from "@/components/storefront/ProductCard";
import type { ProductVM } from "@/lib/productViewModel";

/** Whole class names, so that Tailwind finds them. */
const COLUMNS = {
  comfortable: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
  compact: "grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5",
  // A handful of products in four columns leaves half the row empty; bigger photos fill it.
  few: "grid-cols-2 lg:grid-cols-3",
};

export function ProductGrid({
  products,
  mySizes,
  density = "comfortable",
  eager = 0,
}: {
  products: ProductVM[];
  mySizes?: string[];
  density?: keyof typeof COLUMNS;
  /** How many of the first photos to load at once instead of on scroll. */
  eager?: number;
}) {
  return (
    <div className={`grid gap-x-3 gap-y-6 lg:gap-x-6 lg:gap-y-9 ${COLUMNS[density]}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} mySizes={mySizes} eager={i < eager} />
      ))}
    </div>
  );
}
