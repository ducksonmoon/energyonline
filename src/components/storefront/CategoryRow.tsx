"use client";

import Link from "next/link";
import { inPlace } from "@/components/storefront/inPlace";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { categoryHref, type ShopCategory } from "@/lib/shop";

/** Categories with a picture, for phones. Wider screens have them in the header. With `onSelect` a tap filters the list in place. */
export function CategoryRow({
  categories,
  active,
  onSelect,
}: {
  categories: ShopCategory[];
  active: string;
  onSelect?: (key: string) => void;
}) {
  return (
    <nav aria-label="دسته‌ها، با عکس" className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pb-1 pt-4 lg:hidden">
      {categories.map((c) => {
        const on = c.key === active;
        return (
          <Link
            key={c.key}
            href={categoryHref(c.key)}
            aria-current={on ? "true" : undefined}
            onClick={(e) => inPlace(e, onSelect && (() => onSelect(c.key)))}
            className={`flex w-[66px] flex-none flex-col items-center gap-[5px] text-[13px] ${on ? "font-extrabold" : ""}`}
          >
            <span className="relative block size-[66px] overflow-hidden rounded-shop">
              {c.key === "offers" ? (
                <span aria-hidden="true" className="block bg-tile text-[32px] font-extrabold leading-[70px] text-sale">
                  ٪
                </span>
              ) : (
                <ProductPhoto src={c.image} alt="" iconKey={c.iconKey} iconSize={26} sizes="66px" />
              )}
            </span>
            <span className={`max-w-full truncate border-b-2 leading-[1.7] ${on ? "border-ink" : "border-transparent"}`}>
              {c.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
