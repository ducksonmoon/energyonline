"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryRow } from "@/components/storefront/CategoryRow";
import { DiscountCountdown } from "@/components/storefront/DiscountCountdown";
import { FaqSection } from "@/components/storefront/FaqSection";
import { FlashSaleBanner } from "@/components/storefront/FlashSaleBanner";
import { FlashSaleSection } from "@/components/storefront/FlashSaleSection";
import { OrderSteps } from "@/components/storefront/OrderSteps";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { HeroRail } from "@/components/storefront/rail/HeroRail";
import { ShopShell } from "@/components/storefront/ShopShell";
import { SizeFilter } from "@/components/storefront/SizeFilter";
import { useShopQuery } from "@/components/storefront/useShopQuery";
import type { StoreSettings } from "@/generated/prisma";
import { toFa } from "@/lib/format";
import type { ProductVM } from "@/lib/productViewModel";
import { DEFAULT_QUERY, listProducts, pickRail, type ShopCategory, type ShopSort } from "@/lib/shop";
import type { SiteTexts } from "@/lib/siteTexts";
import { sizeOptions } from "@/lib/sizes";
import { useMySizes, useShopUi } from "@/store/shop";

export function StorefrontApp({
  settings,
  texts,
  categories,
  products,
  flashActive,
}: {
  settings: StoreSettings;
  texts: SiteTexts;
  categories: ShopCategory[];
  products: ProductVM[];
  flashActive: boolean;
}) {
  const [query, setQuery] = useShopQuery();
  // Typing filters at once, but reaches the address bar only after a pause: browsers limit how often it may change.
  const [typed, setTyped] = useState<string | null>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = typed ?? query.search;

  const sizes = useMemo(() => sizeOptions(products.flatMap((p) => p.sizes)), [products]);
  const savedSizes = useMySizes((s) => s.sizes);
  const toggleSize = useMySizes((s) => s.toggle);
  const clearSizes = useMySizes((s) => s.clear);
  // A size saved on an earlier visit may be sold out by now; without a button to turn it off it must not filter.
  const mySizes = useMemo(() => sizes.filter((s) => savedSizes.includes(s)), [sizes, savedSizes]);

  // A shared link may name a category that is empty by now.
  const category = categories.some((c) => c.key === query.category) ? query.category : DEFAULT_QUERY.category;
  const shown = useMemo(
    () => listProducts(products, { category, sort: query.sort, search }, mySizes),
    [products, category, query.sort, search, mySizes]
  );
  const rail = useMemo(() => pickRail(products, mySizes), [products, mySizes]);
  const flashProducts = useMemo(() => products.filter((p) => p.isFlash), [products]);
  const hasOffers = products.some((p) => p.isOffer && p.totalStock > 0);

  const visitList = useShopUi((s) => s.visitList);
  useEffect(() => {
    visitList();
    return () => clearTimeout(typing.current);
  }, [visitList]);

  const listSection = useRef<HTMLElement>(null);
  function showList() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listSection.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  }

  function changeSearch(text: string) {
    if (text && !search) showList();
    setTyped(text);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => setQuery({ search: text }), 400);
  }

  function reset() {
    clearTimeout(typing.current);
    setTyped(null);
    setQuery(DEFAULT_QUERY);
  }

  const selectCategory = (key: string) => setQuery({ category: key });

  return (
    <ShopShell
      settings={settings}
      texts={texts}
      categories={categories}
      activeCategory={category}
      list={{
        search,
        onSearch: changeSearch,
        onCategory: (key) => {
          selectCategory(key);
          showList();
        },
        onHome: () => {
          reset();
          window.scrollTo({ top: 0 });
        },
      }}
      banner={flashActive && <FlashSaleBanner endsAt={settings.flashSaleEndsAt} bannerText={settings.flashSaleBannerText} />}
    >
      <main>
        <HeroRail products={rail} mySizes={mySizes} catalogue={products} />

        {flashActive && (
          <FlashSaleSection
            endsAt={settings.flashSaleEndsAt}
            title={settings.flashSaleTitle}
            subtitle={settings.flashSaleSubtitle}
            products={flashProducts}
            mySizes={mySizes}
          />
        )}

        {products.length > 0 && (
          <section
            id="products"
            ref={listSection}
            aria-label="محصولات"
            className="scroll-mt-[60px] pb-11 lg:scroll-mt-[72px] lg:pb-[88px]"
          >
            {sizes.length > 1 && (
              // On a phone the row runs to the edge of the screen, so that it visibly continues.
              <div className="shop-wrap pt-3.5 max-lg:pl-0 lg:pb-2 lg:pt-7">
                <SizeFilter options={sizes} selected={mySizes} onToggle={toggleSize} onClear={clearSizes} />
              </div>
            )}
            <CategoryRow categories={categories} active={category} onSelect={selectCategory} />

            <div className="shop-wrap">
              {!flashActive && settings.showCountdown && settings.discountEndsAt && hasOffers && category === "all" && !search && (
                <DiscountCountdown endsAt={settings.discountEndsAt} onShow={() => selectCategory("offers")} />
              )}
              <div className="flex items-center justify-between gap-4 pb-2 pt-1.5 text-sm lg:pb-4 lg:text-[15px]">
                <p role="status">
                  {toFa(shown.length)} محصول{mySizes.length > 0 && " در سایز شما"}
                </p>
                <label className="flex items-center gap-1.5 text-ink-soft">
                  <span className="max-[359px]:sr-only">مرتب‌سازی</span>
                  <select
                    value={query.sort}
                    onChange={(e) => setQuery({ sort: e.target.value as ShopSort })}
                    className="h-11 bg-transparent font-semibold text-ink"
                  >
                    <option value="pick">منتخب فروشگاه</option>
                    <option value="low">ارزان‌ترین</option>
                    <option value="high">گران‌ترین</option>
                  </select>
                </label>
              </div>

              {shown.length > 0 ? (
                <ProductGrid
                  products={shown}
                  mySizes={mySizes}
                  search={search}
                  density={products.length <= 3 ? "few" : settings.gridDensity === "compact" ? "compact" : "comfortable"}
                  eager={2}
                />
              ) : (
                <div className="flex flex-col items-start gap-3.5 py-2 text-[15px] leading-[1.8]">
                  <p>
                    {search.trim()
                      ? `برای «${search.trim()}» چیزی در فروشگاه نیست.`
                      : "با این انتخاب چیزی در فروشگاه نیست."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      reset();
                      clearSizes();
                    }}
                    className="h-12 rounded-shop border border-ink px-5 font-bold"
                  >
                    نمایش همه محصولات
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        <div className="border-t border-line">
          <div className="shop-wrap grid gap-x-20 gap-y-10 py-8 lg:grid-cols-[1fr_1.4fr] lg:py-16">
            <OrderSteps
              steps={texts.steps}
              salesPaused={settings.salesPaused}
              salesPausedMessage={settings.salesPausedMessage}
              instagramHandle={settings.instagramHandle}
            />
            <FaqSection faqs={texts.faqs} />
          </div>
        </div>
      </main>
    </ShopShell>
  );
}
