"use client";

import { ProductGrid } from "@/components/storefront/ProductGrid";
import { clockText, useCountdown } from "@/lib/useCountdown";
import type { ProductVM } from "@/lib/productViewModel";

export function FlashSaleSection({
  endsAt,
  title,
  subtitle,
  products,
  mySizes,
}: {
  endsAt: Date | null;
  title: string;
  subtitle: string;
  products: ProductVM[];
  mySizes: string[];
}) {
  const { text, expired } = useCountdown(endsAt, clockText);
  if (expired || products.length === 0) return null;

  return (
    <section id="flash" className="scroll-mt-[72px] border-b border-line py-8 lg:py-14">
      <div className="shop-wrap flex flex-col gap-5 lg:gap-7">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h2 className="text-2xl font-extrabold leading-normal text-sale lg:text-[32px]">{title}</h2>
            <p className="text-sm leading-[1.8] text-ink-mid lg:text-[15px]">{subtitle}</p>
          </div>
          <p className="flex items-baseline gap-2.5 text-sm">
            تا پایان
            <span className="min-w-[8ch] text-xl font-extrabold tabular-nums" dir="ltr">
              {text}
            </span>
          </p>
        </div>
        <ProductGrid products={products} mySizes={mySizes} />
      </div>
    </section>
  );
}
