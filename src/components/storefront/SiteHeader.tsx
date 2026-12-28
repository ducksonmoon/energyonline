"use client";

import { useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, ShoppingBag, X } from "lucide-react";
import { cartItemCount } from "@/lib/cart";
import { toFa } from "@/lib/format";
import { shopHref, type ShopCategory } from "@/lib/shop";
import { useCartStore } from "@/store/cart";
import { useShopUi } from "@/store/shop";

/** On the list itself the header works in place; on any other page the same controls lead back to the list. */
export type ListControls = {
  search: string;
  onSearch: (text: string) => void;
  onCategory: (key: string) => void;
  onHome: () => void;
};

const iconButton = "relative flex size-11 flex-none items-center justify-center";

/** Leaves clicks that open a new tab or window to the browser. */
function inPlace(e: MouseEvent, action: (() => void) | undefined) {
  if (!action || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  action();
}

export function SiteHeader({
  categories,
  active,
  list,
}: {
  categories: ShopCategory[];
  active: string;
  list?: ListControls;
}) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const listVisited = useShopUi((s) => s.listVisited);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="shop-wrap flex h-[60px] items-center gap-x-9 pl-1.5 lg:h-[72px] lg:pl-[clamp(16px,3vw,40px)]">
        {!list && (
          // Back to where the shopper was in the list, filters and all; someone who landed here directly gets the list.
          <Link
            href="/"
            onClick={(e) => inPlace(e, listVisited ? () => router.back() : undefined)}
            aria-label="بازگشت"
            className={`${iconButton} -mr-3 lg:hidden`}
          >
            <ArrowRight aria-hidden="true" size={22} strokeWidth={1.7} />
          </Link>
        )}
        <Link
          href="/"
          onClick={(e) => inPlace(e, list?.onHome)}
          className={`flex h-11 flex-none items-center ${list ? "" : "mx-auto lg:mx-0"}`}
        >
          <Image
            src="/brand/energie-logo-dark.png"
            alt="انرژی، صفحه اصلی"
            width={1984}
            height={321}
            sizes="160px"
            loading="eager"
            className="h-[21px] w-auto lg:h-6"
          />
        </Link>

        <nav aria-label="دسته‌ها" className="no-scrollbar hidden min-w-0 flex-1 gap-[26px] overflow-x-auto lg:flex">
          {categories.map((c) => (
            <Link
              key={c.key}
              href={`${shopHref({ category: c.key })}#products`}
              onClick={(e) => inPlace(e, list && (() => list.onCategory(c.key)))}
              aria-current={c.key === active ? "true" : undefined}
              className={`flex h-11 flex-none items-center border-b-2 text-[15px] ${
                c.key === active ? "border-ink font-extrabold" : "border-transparent"
              }`}
            >
              {c.label}
            </Link>
          ))}
        </nav>

        <div className={`flex flex-none items-center lg:mr-0 lg:gap-3 ${list ? "mr-auto" : ""}`}>
          <SearchField list={list} className="hidden w-[200px] lg:block" inputClass="h-11 bg-tile text-[15px]" />
          {list && (
            <button
              type="button"
              aria-expanded={searchOpen}
              onClick={() => {
                if (searchOpen) list.onSearch("");
                setSearchOpen(!searchOpen);
              }}
              aria-label={searchOpen ? "بستن جستجو" : "جستجو"}
              className={`${iconButton} lg:hidden`}
            >
              {searchOpen ? (
                <X aria-hidden="true" size={22} strokeWidth={1.7} />
              ) : (
                <Search aria-hidden="true" size={22} strokeWidth={1.7} />
              )}
            </button>
          )}
          <CartButton />
        </div>
      </div>

      {searchOpen && (
        <div className="px-4 pb-3 lg:hidden">
          <SearchField list={list} autoFocus inputClass="h-12 border border-ink bg-white text-base" />
        </div>
      )}
    </header>
  );
}

function SearchField({
  list,
  className = "",
  inputClass,
  autoFocus,
}: {
  list?: ListControls;
  className?: string;
  inputClass: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const field = {
    type: "search",
    name: "q",
    autoFocus,
    "aria-label": "جستجوی محصول",
    placeholder: "جستجوی محصول",
    className: `w-full rounded-shop px-3.5 placeholder:text-ink-soft ${inputClass}`,
  };
  if (list) {
    return (
      <div className={className}>
        <input
          {...field}
          value={list.search}
          onChange={(e) => list.onSearch(e.target.value)}
          // The list is already filtered; the search key only puts the phone's keyboard away.
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      </div>
    );
  }
  return (
    <form
      action="/"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const search = String(new FormData(e.currentTarget).get("q") ?? "");
        if (search.trim()) router.push(`${shopHref({ search })}#products`);
      }}
    >
      <input {...field} />
    </form>
  );
}

function CartButton() {
  const count = useCartStore((s) => cartItemCount(s.items));
  const setCartOpen = useShopUi((s) => s.setCartOpen);
  return (
    <button
      type="button"
      onClick={() => setCartOpen(true)}
      aria-label={count > 0 ? `سبد خرید، ${toFa(count)} عدد` : "سبد خرید"}
      className={`${iconButton} lg:w-auto lg:gap-2.5 lg:rounded-shop lg:border lg:border-ink lg:px-3.5 lg:text-[15px] lg:font-semibold`}
    >
      <ShoppingBag aria-hidden="true" size={22} strokeWidth={1.7} className="lg:hidden" />
      <span className="hidden lg:inline">سبد</span>
      {count > 0 && (
        <span className="absolute right-0.5 top-[3px] h-[18px] min-w-[18px] rounded-full bg-highlight px-1 text-xs font-extrabold leading-[19px] lg:static lg:h-[22px] lg:min-w-[22px] lg:text-[13px] lg:leading-[23px]">
          {toFa(count)}
        </span>
      )}
    </button>
  );
}
