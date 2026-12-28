"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { useAddToCart } from "@/components/storefront/useAddToCart";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { mySizesInStock } from "@/lib/shop";
import { formatSize, sizeLabel } from "@/lib/sizes";

export function ProductCard({
  product,
  mySizes = [],
  eager,
}: {
  product: ProductVM;
  mySizes?: string[];
  eager?: boolean;
}) {
  const [choosing, setChoosing] = useState(false);
  const tile = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const addToCart = useAddToCart();

  const href = `/product/${product.id}`;
  const soldOut = product.totalStock === 0;
  const mine = mySizesInStock(product, mySizes);
  const oneTap = mine.length === 1 ? mine[0] : null;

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
    if (size) addToCart(product, size);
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
            src={product.image}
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
            onClick={() => (oneTap ? addToCart(product, oneTap) : setChoosing(true))}
            aria-label={
              oneTap ? `افزودن ${product.name} ${sizeLabel(oneTap)} به سبد` : `انتخاب سایز ${product.name}`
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
            aria-label={`سایز ${product.name}`}
            className="absolute inset-x-2 bottom-2 flex flex-wrap rounded-shop bg-white p-1"
          >
            {product.sizes
              .filter((s) => s.stock > 0)
              .map(({ size }) => (
                <button
                  key={size}
                  data-size
                  type="button"
                  onClick={() => finishChoosing(size)}
                  aria-label={`افزودن ${sizeLabel(size)} به سبد`}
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
