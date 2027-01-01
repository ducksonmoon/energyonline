"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ColorDot } from "@/components/storefront/ColorDot";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { useAddToCart } from "@/components/storefront/useAddToCart";
import { replaceAddress, useAddress } from "@/components/storefront/useAddress";
import { colorPhotos, pieceLabel, shownColor, type ProductColor } from "@/lib/colors";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { categoryHref, obviousSize, productHref } from "@/lib/shop";
import type { SiteTexts } from "@/lib/siteTexts";
import { formatSize, sizeKey } from "@/lib/sizes";
import { useMySizes } from "@/store/shop";

/** The size guide is for clothes; these have no chest, waist or length. */
const NO_SIZE_GUIDE = ["shoes", "socks", "bag", "backpack", "accessories", "watch", "glasses", "perfume"];

/** How many pieces there are of a size in this color, whichever way it is written there. */
const inColor = (color: ProductColor, size: string) => color.sizes.find((s) => sizeKey(s.size) === sizeKey(size));

export function ProductView({
  product,
  facts,
  sizeGuide,
}: {
  product: ProductVM;
  facts: SiteTexts["facts"];
  sizeGuide: SiteTexts["sizeGuide"];
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const mySizes = useMySizes((s) => s.sizes);
  const sizeButtons = useRef<HTMLDivElement>(null);
  const addToCart = useAddToCart();

  const { colors } = product;
  const wanted = new URLSearchParams(useAddress()).get("color");
  // The address holds the chosen color, so that the link opens in it for someone else too.
  const color = colors.find((c) => c.name === wanted) ?? shownColor(colors, mySizes);
  const { photos, of } = colorPhotos(colors, color);

  const soldOut = product.totalStock === 0;
  const chosenHere = chosen && inColor(color, chosen);
  const size = chosenHere && chosenHere.stock > 0 ? chosenHere.size : obviousSize(color, mySizes);

  function choose(next: ProductColor, nextSize: string | null = chosen) {
    setChosen(nextSize);
    replaceAddress(productHref(product.id, next.name));
  }

  function buy() {
    if (size) return addToCart(product, color, size);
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
        <Link href={categoryHref(product.categoryKey)} className="flex h-11 items-center text-ink">
          {product.catLabel}
        </Link>
      </nav>

      <div className="lg:grid lg:grid-cols-[1.5fr_minmax(0,1fr)] lg:items-start lg:gap-[72px]">
        <ProductGallery
          key={color.id}
          photos={photos}
          name={colors.length > 1 ? `${product.name} ${of ?? color.name}` : product.name}
          iconKey={product.iconKey}
          note={of && `عکس رنگ ${of}`}
        />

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

          {color.name && (
            <div className="order-2 mt-4 lg:mt-5">
              <p className="text-sm">
                رنگ: <strong>{color.name}</strong>
              </p>
              {colors.length > 1 && (
                <div role="group" aria-label="رنگ" className="flex flex-wrap gap-2 pt-2">
                  {colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={c === color}
                      aria-label={c.totalStock > 0 ? c.name : `${c.name}، ناموجود`}
                      title={c.name}
                      onClick={() => choose(c)}
                      className={`relative h-[72px] w-[54px] overflow-hidden rounded-shop border ${
                        c === color ? "border-ink ring-1 ring-ink" : "border-edge hover:border-ink"
                      } ${c.totalStock === 0 ? "opacity-45" : ""}`}
                    >
                      {c.images[0] ? (
                        <ProductPhoto src={c.images[0]} alt="" iconKey={product.iconKey} iconSize={20} sizes="54px" />
                      ) : (
                        <span className="flex size-full items-center justify-center">
                          <ColorDot hex={c.hex} size={26} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div
            ref={sizeButtons}
            role="group"
            aria-label="سایز"
            className="order-2 mt-4 grid grid-cols-[repeat(auto-fit,minmax(68px,1fr))] gap-2 lg:mt-5"
          >
            {product.sizes.map(({ size: s }) => {
              const stock = inColor(color, s)?.stock ?? 0;
              const on = size != null && sizeKey(s) === sizeKey(size);
              // Sold out in this color but not in another: a tap goes there instead of ending here.
              const other = stock === 0 && colors.find((c) => (inColor(c, s)?.stock ?? 0) > 0);
              if (other) {
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => choose(other, s)}
                    aria-label={`سایز ${formatSize(s)} در رنگ ${color.name} تمام شده. دیدن رنگ ${other.name}`}
                    className="flex h-[60px] min-w-0 flex-col items-center justify-center rounded-shop border border-dashed border-[#bdbbb6] bg-white px-1 leading-normal hover:border-ink"
                  >
                    <span className="text-base font-bold text-ink-soft line-through">{formatSize(s)}</span>
                    <span className="max-w-full truncate text-xs">در {other.name}</span>
                  </button>
                );
              }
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
              {soldOut ? "فعلاً ناموجود است" : size ? `افزودن ${pieceLabel(color.name, size)} به سبد` : "یک سایز انتخاب کنید"}
            </button>
          </div>

          {sizeGuide.length > 0 && !NO_SIZE_GUIDE.includes(product.iconKey) && <SizeGuide rows={sizeGuide} />}
          {product.description && (
            <p className="order-5 whitespace-pre-line border-b border-line py-3.5 text-sm leading-[1.9] lg:order-1 lg:mt-5 lg:border-0 lg:p-0 lg:text-[15px] lg:text-ink-mid">
              {product.description}
            </p>
          )}
          <ul className="order-6 divide-y divide-line text-sm leading-[1.8]">
            {facts.map(({ title, text }) => (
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

function SizeGuide({ rows }: { rows: SiteTexts["sizeGuide"] }) {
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
          {rows.map(({ size, chest, waist, length }) => (
            <tr key={size}>
              <th scope="row" className="py-2">
                {size}
              </th>
              {[chest, waist, length].map((n, i) => (
                <td key={i} className="py-2">
                  {n > 0 ? toFa(n) : "—"}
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
