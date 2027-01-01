"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ColorDot } from "@/components/storefront/ColorDot";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { useAddToCart } from "@/components/storefront/useAddToCart";
import { colorPhotos, pieceLabel, shownColor, type ProductColor } from "@/lib/colors";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { mySizesInStock, productHref } from "@/lib/shop";
import { formatSize } from "@/lib/sizes";

/** More dots than this would break into a second line on a phone. */
const MAX_DOTS = 6;

export function ProductCard({
  product,
  mySizes = [],
  search,
  eager,
}: {
  product: ProductVM;
  mySizes?: string[];
  search?: string;
  eager?: boolean;
}) {
  const [choosing, setChoosing] = useState(false);
  const tile = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const addToCart = useAddToCart();

  const { colors } = product;
  const manyColors = colors.length > 1;
  const [picked, setPicked] = useState<ProductColor | null>(null);
  const color = (picked && colors.find((c) => c.id === picked.id)) ?? shownColor(colors, mySizes, search);
  // The product's page opens in the same color by itself, unless it was picked or searched for here.
  const href = productHref(product.id, color === shownColor(colors, mySizes) ? "" : color.name);
  const photo = colorPhotos(colors, color).photos[0] ?? null;
  const soldOut = product.totalStock === 0;
  const mine = mySizesInStock(product, mySizes);
  // One tap is enough only when there is a single piece it can mean.
  const choices = colors.flatMap((c) => mySizesInStock(c, mySizes));
  const oneTap = choices.length === 1 && mySizesInStock(color, mySizes).length === 1 ? choices[0] : null;
  const onSale = colors.filter((c) => c.totalStock > 0);

  useEffect(() => {
    if (!choosing) return;
    tile.current?.querySelector<HTMLButtonElement>("[data-size]")?.focus({ preventScroll: true });
    const close = (e: PointerEvent) => {
      if (!tile.current?.contains(e.target as Node)) setChoosing(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [choosing]);

  function finishChoosing(size?: string) {
    setChoosing(false);
    if (size) addToCart(product, color, size);
    requestAnimationFrame(() => plus.current?.focus({ preventScroll: true }));
  }

  return (
    <article className="flex min-w-0 flex-col gap-2.5">
      <div
        ref={tile}
        className="relative aspect-[3/4] overflow-hidden rounded-shop"
        onKeyDown={(e) => {
          if (e.key === "Escape" && choosing) finishChoosing();
        }}
      >
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <ProductPhoto
            src={photo}
            alt={product.name}
            iconKey={product.iconKey}
            sizes="(min-width: 1440px) 340px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            eager={eager}
            className={soldOut ? "opacity-50" : ""}
          />
        </Link>

        <CardTag product={product} soldOut={soldOut} />

        {!soldOut && !choosing && (
          <button
            ref={plus}
            type="button"
            onClick={() => (oneTap ? addToCart(product, color, oneTap) : setChoosing(true))}
            aria-label={
              oneTap
                ? `افزودن ${product.name}، ${pieceLabel(color.name, oneTap)} به سبد`
                : `انتخاب ${onSale.length > 1 ? "رنگ و " : ""}سایز ${product.name}`
            }
            className={`absolute bottom-2 left-2 flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-shop px-3 text-[15px] font-extrabold ${oneTap ? "bg-highlight" : "bg-white"}`}
          >
            {oneTap && <span>{formatSize(oneTap)}</span>}
            <Plus aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
        )}

        {choosing && (
          <div
            role="group"
            aria-label={`${onSale.length > 1 ? "رنگ و " : ""}سایز ${product.name}`}
            className="absolute inset-x-2 bottom-2 flex flex-wrap rounded-shop bg-white p-1"
          >
            {onSale.length > 1 && (
              <div className="flex basis-full flex-wrap border-b border-line pb-1">
                {onSale.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.name}
                    title={c.name}
                    aria-pressed={c === color}
                    onClick={() => setPicked(c)}
                    className="flex h-11 min-w-9 flex-auto items-center justify-center rounded-shop-inner hover:bg-tile"
                  >
                    <span className={`flex rounded-full p-[3px] ${c === color ? "ring-2 ring-ink" : ""}`}>
                      <ColorDot hex={c.hex} photo={c.images[0]} size={20} />
                    </span>
                  </button>
                ))}
              </div>
            )}
            {color.sizes
              .filter((s) => s.stock > 0)
              .map(({ size }) => (
                <button
                  key={size}
                  data-size
                  type="button"
                  onClick={() => finishChoosing(size)}
                  aria-label={`افزودن ${pieceLabel(color.name, size)} به سبد`}
                  className="h-11 min-w-[30px] flex-auto whitespace-nowrap rounded-shop-inner px-1 text-[15px] font-bold hover:bg-tile"
                >
                  {formatSize(size)}
                </button>
              ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-[3px] text-sm leading-[1.6]">
        <h3 className="font-semibold">
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span>{product.priceFa}</span>
          {product.originalPriceFa && <s className="text-[13px] text-ink-soft">{product.originalPriceFa}</s>}
        </p>
        {manyColors && (
          <p className="flex items-center gap-1.5 py-0.5">
            <span className="sr-only">رنگ‌ها: {colors.map((c) => c.name).join("، ")}</span>
            {colors.slice(0, MAX_DOTS).map((c) => (
              <ColorDot key={c.id} hex={c.hex} photo={c.images[0]} faded={c.totalStock === 0} />
            ))}
            {colors.length > MAX_DOTS && (
              <span aria-hidden="true" className="text-[13px] text-ink-soft">
                +{toFa(colors.length - MAX_DOTS)}
              </span>
            )}
          </p>
        )}
        <p className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[13px]">
          {product.sizes.map(({ size, stock }) =>
            stock > 0 ? (
              <span key={size} className={mine.includes(size) ? "font-extrabold" : ""}>
                {formatSize(size)}
              </span>
            ) : (
              <s key={size} className="text-ink-soft">
                {formatSize(size)}
              </s>
            )
          )}
        </p>
      </div>
    </article>
  );
}

function CardTag({ product, soldOut }: { product: ProductVM; soldOut: boolean }) {
  const text = soldOut ? "ناموجود" : product.isOffer ? `٪${toFa(product.discountPct)}` : product.isNew ? "جدید" : null;
  if (!text) return null;
  return (
    <span
      className={`pointer-events-none absolute right-2 top-2 rounded-shop-inner bg-white px-2 py-0.5 text-[13px] font-extrabold ${product.isOffer && !soldOut ? "text-sale" : ""}`}
    >
      {text}
    </span>
  );
}
