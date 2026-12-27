"use client";

import { useState } from "react";
import Image from "next/image";
import { CategoryIcon } from "@/components/storefront/CategoryIcon";

/** A product photo that blends into its grey tile, or the category's icon when there is no photo or it cannot be loaded. The parent sets the size. */
export function ProductPhoto({
  src,
  alt,
  iconKey,
  sizes,
  iconSize = 40,
  eager = false,
  className = "",
}: {
  src: string | null;
  alt: string;
  iconKey: string;
  sizes: string;
  iconSize?: number;
  eager?: boolean;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <span className={`absolute inset-0 isolate block bg-tile ${className}`}>
      {src && src !== failedSrc ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          quality={90}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailedSrc(src)}
          className="photo-blend object-contain p-[7%]"
        />
      ) : (
        <span className="flex size-full items-center justify-center text-ink-soft">
          <CategoryIcon iconKey={iconKey} size={iconSize} />
        </span>
      )}
    </span>
  );
}
