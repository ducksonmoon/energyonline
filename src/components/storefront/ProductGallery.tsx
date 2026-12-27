"use client";

import { useRef, useState } from "react";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";

/** Swipe on a phone, thumbnails beside it on a wide screen. Both move the same strip of photos. */
export function ProductGallery({ product }: { product: ProductVM }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const photos: (string | null)[] = product.images.length > 0 ? product.images : [null];

  function show(i: number) {
    const photo = strip.current?.children[i] as HTMLElement | undefined;
    if (photo) strip.current?.scrollTo({ left: photo.offsetLeft, behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative">
        <div
          ref={strip}
          onScroll={(e) => {
            const { scrollLeft, clientWidth } = e.currentTarget;
            setIndex(Math.round(Math.abs(scrollLeft) / clientWidth));
          }}
          className="no-scrollbar relative flex aspect-square snap-x snap-mandatory overflow-x-auto bg-tile lg:aspect-auto lg:h-[680px] lg:max-h-[calc(100vh-140px)] lg:min-h-[420px] lg:rounded-shop"
        >
          {photos.map((src, i) => (
            <div key={i} className="relative w-full flex-none snap-center">
              <ProductPhoto
                src={src}
                alt={photos.length > 1 ? `${product.name}، عکس ${toFa(i + 1)}` : product.name}
                iconKey={product.iconKey}
                iconSize={72}
                sizes="(min-width: 1440px) 820px, (min-width: 1024px) 58vw, 100vw"
                eager={i === 0}
              />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <div aria-hidden="true" className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden">
            {photos.map((_, i) => (
              <i key={i} className={`h-[3px] w-5 rounded-full ${i === index ? "bg-ink" : "bg-ink/20"}`} />
            ))}
          </div>
        )}
      </div>
      {photos.length > 1 && (
        <div className="hidden flex-wrap gap-2 lg:flex">
          {photos.map((src, i) => (
            <button
              key={i}
              type="button"
              onClick={() => show(i)}
              aria-label={`عکس ${toFa(i + 1)}`}
              aria-current={i === index ? "true" : undefined}
              className={`relative h-20 w-[60px] overflow-hidden rounded-shop border ${i === index ? "border-ink" : "border-transparent"}`}
            >
              <ProductPhoto src={src} alt="" iconKey={product.iconKey} iconSize={20} sizes="60px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
