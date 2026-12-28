"use client";

import type { CSSProperties, ReactNode } from "react";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { Notice } from "@/components/storefront/Notice";
import { SiteFooter } from "@/components/storefront/SiteFooter";
import { SiteHeader, type ListControls } from "@/components/storefront/SiteHeader";
import type { StoreSettings } from "@/generated/prisma";
import type { SiteTexts } from "@/lib/siteTexts";
import type { ShopCategory } from "@/lib/shop";

/** What every page of the shop has in common: header, cart, confirmations and footer. */
export function ShopShell({
  settings,
  texts,
  categories,
  activeCategory,
  list,
  banner,
  buyBar = false,
  children,
}: {
  settings: StoreSettings;
  texts: SiteTexts;
  categories: ShopCategory[];
  activeCategory: string;
  list?: ListControls;
  banner?: ReactNode;
  /** The page has a buy button fixed to the bottom of the phone's screen, which must cover nothing. */
  buyBar?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`energy-root min-h-screen ${buyBar ? "[--buy-bar:79px] max-lg:pb-[calc(var(--buy-bar)+env(safe-area-inset-bottom))]" : ""}`}
      style={{ "--accent": settings.accentColor } as CSSProperties}
    >
      {banner}
      <SiteHeader categories={categories} active={activeCategory} list={list} />
      {children}
      <SiteFooter settings={settings} tagline={texts.tagline} />
      <Notice />
      <CartDrawer
        accentColor={settings.accentColor}
        salesPaused={settings.salesPaused}
        salesPausedMessage={settings.salesPausedMessage}
        instagramHandle={settings.instagramHandle}
      />
    </div>
  );
}
