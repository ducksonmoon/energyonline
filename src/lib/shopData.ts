import { cache } from "react";
import { isFlashSaleActive } from "@/lib/derived";
import { toProductVM } from "@/lib/productViewModel";
import { getCategories, getProductsWithRelations, getStoreSettings } from "@/lib/queries";
import { shopCategories } from "@/lib/shop";
import { parseSiteTexts } from "@/lib/siteTexts";

/** Everything the shop's pages are made of. Read once per request, so a page and its metadata share it. */
export const getShop = cache(async () => {
  const [settings, allCategories, rows] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    getProductsWithRelations(),
  ]);
  const flashActive = isFlashSaleActive(settings);
  const products = rows.map((p) => toProductVM(p, flashActive));
  return {
    settings,
    texts: parseSiteTexts(settings.siteTexts),
    flashActive,
    products,
    /** Also the empty ones; `categories` holds what the shop shows. */
    allCategories,
    categories: shopCategories(allCategories, products),
  };
});
