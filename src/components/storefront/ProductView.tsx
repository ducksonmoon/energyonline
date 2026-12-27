"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { useAddToCart } from "@/components/storefront/useAddToCart";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { obviousSize, shopHref } from "@/lib/shop";
import { formatSize, sizeLabel } from "@/lib/sizes";
import { useMySizes } from "@/store/shop";

const SIZE_GUIDE = [
  ["S", 92, 74, 66],
  ["M", 98, 80, 68],
  ["L", 104, 86, 70],
  ["XL", 110, 92, 72],
] as const;

/** The table above is for clothes; these have no chest, waist or length. */
const NO_SIZE_GUIDE = ["shoes", "socks", "bag", "backpack", "accessories", "watch", "glasses", "perfume"];

const FACTS = [
  ["اورجینال.", "خریداری‌شده از ترکیه."],
  ["همین حالا در فروشگاه.", "موجودی سایت، موجودی واقعی فروشگاه است."],
  ["بازگشت تا ۲۴ ساعت.", "اگر کالا مشکل داشت و اتیکت آن جدا نشده بود."],
];

export function ProductView({ product }: { product: ProductVM }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const mySizes = useMySizes((s) => s.sizes);
  const sizeButtons = useRef<HTMLDivElement>(null);
  const addToCart = useAddToCart();

  const soldOut = product.totalStock === 0;
  const size = chosen ?? obviousSize(product, mySizes);

  function buy() {
    if (size) return addToCart(product, size);
    // Nothing chosen yet: take the shopper to the choice instead of refusing.
    const first = sizeButtons.current?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
    first?.focus({ preventScroll: true });
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] lg:px-[clamp(16px,3vw,40px)] lg:pt-4">
      <nav aria-label="مسیر" className="hidden items-center gap-2 text-sm text-ink-soft lg:flex">
        <Link href="/" className="flex h-11 items-center text-ink">
          فروشگاه
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`${shopHref({ category: product.categoryKey })}#products`} className="flex h-11 items-center text-ink">
          {product.catLabel}
        </Link>
      </nav>

      <div className="lg:grid lg:grid-cols-[1.5fr_minmax(0,1fr)] lg:items-start lg:gap-[72px]">
        <ProductGallery product={product} />

        <div className="flex max-w-[640px] flex-col px-4 pb-8 pt-[18px] max-lg:mx-auto lg:max-w-[480px] lg:p-0">
          <h1 className="order-1 text-xl font-extrabold leading-[1.6] lg:text-[32px] lg:leading-normal">
            {product.name}
          </h1>
          <p className="order-1 flex flex-wrap items-baseline gap-x-2.5 text-base lg:mt-1.5 lg:gap-x-3 lg:text-xl">
            <span>{product.priceFa}</span>
            {product.originalPriceFa && (
              <>
                <s className="text-sm text-ink-soft lg:text-base">{product.originalPriceFa}</s>
                <span className="text-sm font-extrabold text-sale lg:text-base">٪{toFa(product.discountPct)}</span>
              </>
            )}
          </p>

          <div
            ref={sizeButtons}
            role="group"
            aria-label="سایز"
            className="order-2 mt-4 grid grid-cols-[repeat(auto-fit,minmax(68px,1fr))] gap-2 lg:mt-5"
          >
            {product.sizes.map(({ size: s, stock }) => {
              const on = s === size;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={stock === 0}
                  aria-pressed={on}
                  onClick={() => setChosen(s)}
                  className={`flex h-[60px] flex-col items-center justify-center rounded-shop border leading-normal ${
                    on
                      ? "border-ink bg-ink text-white"
                      : stock > 0
                        ? "border-[#bdbbb6] bg-white hover:border-ink"
                        : "border-tile bg-tile text-ink-soft"
                  }`}
                >
                  <span className={`text-base font-bold ${stock === 0 ? "line-through" : ""}`}>{formatSize(s)}</span>
                  <span className={`text-xs ${on ? "" : "text-ink-soft"}`}>
                    {stock > 0 ? `${toFa(stock)} عدد` : "ناموجود"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="order-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:p-3 max-lg:pb-[calc(12px+env(safe-area-inset-bottom))] lg:mt-5">
            <button
              type="button"
              onClick={buy}
              disabled={soldOut}
              className={`h-[54px] w-full rounded-shop text-base font-bold lg:h-14 ${
                size && !soldOut ? "bg-ink text-white" : "bg-line text-ink-mid"
              }`}
            >
              {soldOut ? "فعلاً ناموجود است" : size ? `افزودن ${sizeLabel(size)} به سبد` : "یک سایز انتخاب کنید"}
            </button>
          </div>

          {!NO_SIZE_GUIDE.includes(product.iconKey) && <SizeGuide />}
          {product.description && (
            <p className="order-5 whitespace-pre-line border-b border-line py-3.5 text-sm leading-[1.9] lg:order-1 lg:mt-5 lg:border-0 lg:p-0 lg:text-[15px] lg:text-ink-mid">
              {product.description}
            </p>
          )}
          <ul className="order-6 divide-y divide-line text-sm leading-[1.8]">
            {FACTS.map(([title, text]) => (
              <li key={title} className="py-3">
                <strong>{title}</strong> {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function SizeGuide() {
  return (
    <details className="fold order-4 mt-2 border-b border-line lg:mt-4">
      <summary className="flex min-h-12 items-center justify-between text-sm font-semibold">
        راهنمای سایز
        <ChevronDown aria-hidden="true" size={18} strokeWidth={1.6} />
      </summary>
      <table className="mb-1.5 w-full table-fixed text-right text-sm">
        <thead className="text-ink-soft">
          <tr>
            {["سایز", "سینه", "کمر", "قد"].map((h) => (
              <th key={h} scope="col" className="py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          {SIZE_GUIDE.map(([size, ...cm]) => (
            <tr key={size}>
              <th scope="row" className="py-2">
                {size}
              </th>
              {cm.map((n, i) => (
                <td key={i} className="py-2">
                  {toFa(n)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pb-3.5 text-[13px] text-ink-soft">اندازه‌ها به سانتی‌متر است.</p>
    </details>
  );
}
