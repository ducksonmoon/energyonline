"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CategoryIcon } from "@/components/storefront/CategoryIcon";
import { colorPhotos, type ProductColor } from "@/lib/colors";
import type { ProductVM } from "@/lib/productViewModel";

type Mount = {
  hold: "hook" | "clips" | "shelf";
  /** The most room it takes on the rail at full size, in pixels. */
  width: number;
  height: number;
  /** Width / height until the photo itself is known. */
  ratio: number;
};

const HOOK: Mount = { hold: "hook", width: 188, height: 230, ratio: 0.9 };
const SHELF: Mount = { hold: "shelf", width: 164, height: 150, ratio: 1.35 };
const MOUNTS: Record<string, Mount> = {
  pants: { hold: "clips", width: 130, height: 303, ratio: 0.4 },
  socks: { hold: "clips", width: 160, height: 217, ratio: 0.75 },
  shoes: SHELF,
  accessories: SHELF,
  watch: SHELF,
  glasses: SHELF,
  perfume: SHELF,
  gift: SHELF,
};
/** Without a photo: a card with the category's icon, hung like a price tag. */
const TAG: Mount = { hold: "hook", width: 150, height: 200, ratio: 0.75 };

export function mountOf(product: Pick<ProductVM, "iconKey" | "image">): Mount {
  return product.image ? (MOUNTS[product.iconKey] ?? HOOK) : TAG;
}

/** One garment on the rail. Wire and photo are separate layers, because the photo is blended into the background. */
export function HangingProduct({ product, color }: { product: ProductVM; color: ProductColor }) {
  const colorPhoto: string | null = colorPhotos(product.colors, color).photos[0] ?? null;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  // A photo that cannot be loaded would leave a bare hanger.
  const image = colorPhoto === failedImage ? null : colorPhoto;
  const mount = mountOf({ iconKey: product.iconKey, image });
  const [photoRatio, setPhotoRatio] = useState<number | null>(null);
  const ratio = (image && photoRatio) || mount.ratio;

  const photo = (
    <span data-rail="swing" className={`absolute inset-0 origin-top ${image ? "photo-blend" : ""}`}>
      <span className="absolute inset-x-0 bottom-0 top-[calc(var(--t)+var(--drop))]">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1320px) 210px, 150px"
            quality={90}
            loading="eager"
            draggable={false}
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              if (naturalWidth && naturalHeight) setPhotoRatio(naturalWidth / naturalHeight);
            }}
            onError={() => setFailedImage(image)}
            className="object-contain object-top"
          />
        ) : (
          <span className="flex size-full items-center justify-center rounded-shop bg-tile text-ink-soft">
            <CategoryIcon iconKey={product.iconKey} size={36} />
          </span>
        )}
      </span>
    </span>
  );
  const wire = (
    <span data-rail="swing" aria-hidden="true" className="absolute inset-0 origin-top">
      <Wire hold={mount.hold} />
    </span>
  );

  return (
    <Link
      href={`/product/${product.id}`}
      data-rail="slot"
      draggable={false}
      className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-ink no-underline lg:gap-3"
    >
      <span
        className="relative block pt-[calc(var(--t)+var(--drop))]"
        style={{ width: `min(var(--z) * ${mount.width}px, var(--z) * ${mount.height}px * ${ratio.toFixed(3)})` }}
      >
        <span className="block" style={{ aspectRatio: ratio.toFixed(3) }} />
        {mount.hold === "hook" ? [wire, photo].map(keyed) : [photo, wire].map(keyed)}
      </span>
      <span
        data-rail="tag"
        className="flex w-full flex-col items-center px-1 text-center text-[13px] leading-[1.6] lg:text-[15px]"
      >
        <span className="max-w-full truncate font-bold lg:line-clamp-2 lg:whitespace-normal">{product.name}</span>
        <span>{product.priceFa}</span>
      </span>
    </Link>
  );
}

const keyed = (layer: React.ReactElement, i: number) => <span key={i} className="contents">{layer}</span>;

const METAL = "#8f8d87";

/** Everything hangs from one hook, the point it swings around; a second one would lift off the rail. */
function Wire({ hold }: { hold: Mount["hold"] }) {
  const length = hold === "hook" ? 80 : 60;
  const bar = "absolute top-[calc(var(--t)+var(--drop)*0.6)] h-[calc(var(--t)*0.09)] rounded-full bg-current";
  const clip =
    "absolute top-[calc(var(--t)+var(--drop)*0.45)] h-[calc(var(--drop)*0.55+var(--z)*12px)] w-[calc(var(--t)*0.25)] -translate-x-1/2 bg-current";
  const cord = "absolute bottom-0 top-[calc(var(--t)+var(--drop)*0.6)] w-[calc(var(--t)*0.07)] bg-current";
  return (
    <span style={{ color: METAL }}>
      <svg
        viewBox={`0 0 24 ${length}`}
        className="absolute left-1/2 top-0 overflow-visible"
        style={{
          width: "calc(var(--t) * 24 / 44)",
          height: `calc(var(--t) * ${length} / 44)`,
          marginLeft: "calc(var(--t) * -12 / 44)",
        }}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d={`M23 2A5.5 5.5 0 0 0 12 2V${length}`} />
      </svg>
      {hold === "clips" && (
        <>
          <i className={`${bar} inset-x-[6%]`} />
          <i className={`${clip} left-[17%]`} />
          <i className={`${clip} left-[83%]`} />
        </>
      )}
      {hold === "shelf" && (
        <>
          <i className={`${bar} -inset-x-[5%]`} />
          <i className={`${cord} -left-[5%]`} />
          <i className={`${cord} -right-[5%]`} />
          <i className="absolute -inset-x-[9%] top-full h-[calc(var(--t)*0.11)] rounded-full bg-current" />
        </>
      )}
    </span>
  );
}
