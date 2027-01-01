import type { ProductVM } from "@/lib/productViewModel";
import { sizeFits } from "@/lib/sizes";

export type ShopSort = "pick" | "low" | "high";
export type ShopQuery = { category: string; sort: ShopSort; search: string };

export const DEFAULT_QUERY: ShopQuery = { category: "all", sort: "pick", search: "" };
/** Everything discounted, shown next to the real categories. */
export const OFFERS = { key: "offers", label: "تخفیف‌ها", iconKey: "offers" };
/** Not for a real category: the shop's own lists have these addresses. */
export const RESERVED_CATEGORY_KEYS = [DEFAULT_QUERY.category, OFFERS.key];

/** Reads the list's state from the address, so a filtered list survives the back button and can be shared. */
export function parseShopQuery(queryString: string): ShopQuery {
  const params = new URLSearchParams(queryString);
  const sort = params.get("sort");
  return {
    category: params.get("cat") || DEFAULT_QUERY.category,
    sort: sort === "low" || sort === "high" ? sort : DEFAULT_QUERY.sort,
    search: params.get("q") ?? DEFAULT_QUERY.search,
  };
}

export function shopHref(query: Partial<ShopQuery>): string {
  const params = new URLSearchParams();
  if (query.category && query.category !== DEFAULT_QUERY.category) params.set("cat", query.category);
  if (query.sort && query.sort !== DEFAULT_QUERY.sort) params.set("sort", query.sort);
  if (query.search?.trim()) params.set("q", query.search.trim());
  const text = params.toString();
  return text ? `/?${text}` : "/";
}

/** A category's own page, which can be found, shared and opened in a new tab. */
export function categoryHref(key: string): string {
  return key === DEFAULT_QUERY.category ? "/" : `/category/${encodeURIComponent(key)}`;
}

/** A product's page, opened in this color. The address carries its name, so the link can be shared. */
export function productHref(productId: string, colorName = ""): string {
  return `/product/${productId}${colorName && `?${new URLSearchParams({ color: colorName })}`}`;
}

/** The in-stock sizes of a product, or of one of its colors, that fit any of the shopper's own sizes. */
export function mySizesInStock(product: Pick<ProductVM, "sizes">, mySizes: string[]): string[] {
  return product.sizes.filter((s) => s.stock > 0 && mySizes.some((mine) => sizeFits(s.size, mine))).map((s) => s.size);
}

/** The size that needs no choosing: the only one that fits the shopper, or the only one left. */
export function obviousSize(product: Pick<ProductVM, "sizes">, mySizes: string[]): string | null {
  const mine = mySizesInStock(product, mySizes);
  if (mine.length === 1) return mine[0];
  const inStock = product.sizes.filter((s) => s.stock > 0);
  return inStock.length === 1 ? inStock[0].size : null;
}

export function listProducts(products: ProductVM[], query: ShopQuery, mySizes: string[]): ProductVM[] {
  const words = query.search.toLowerCase().split(/\s+/).filter(Boolean);
  const list = products.filter(
    (p) =>
      (query.category === "all" || (query.category === OFFERS.key ? p.isOffer : p.categoryKey === query.category)) &&
      (mySizes.length === 0 || mySizesInStock(p, mySizes).length > 0) &&
      // Word by word, so that "هودی قرمز" finds the hoodie that comes in red.
      words.every((word) => [p.name, p.catLabel, ...p.colors.map((c) => c.name)].join(" ").toLowerCase().includes(word))
  );
  const byPrice = query.sort === "low" ? 1 : query.sort === "high" ? -1 : 0;
  // Sold-out products stay visible, but never ahead of something that can be bought.
  return list.sort(
    (a, b) => Number(a.totalStock === 0) - Number(b.totalStock === 0) || byPrice * (a.price - b.price)
  );
}

/**
 * What hangs on the rail: only what is in stock, and nothing the admin took
 * off. The admin's own picks come first, then products with a photo, one per
 * category before a second from the same one.
 */
export function pickRail(products: ProductVM[], mySizes: string[], limit = 4): ProductVM[] {
  const available = products.filter(
    (p) => p.totalStock > 0 && !p.offRail && (mySizes.length === 0 || mySizesInStock(p, mySizes).length > 0)
  );
  const seen = new Map<string, number>();
  const ranked = [...available]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || Number(!!b.image) - Number(!!a.image))
    .map((p) => {
      const repeat = seen.get(p.categoryKey) ?? 0;
      seen.set(p.categoryKey, repeat + 1);
      return { p, rank: p.featured ? -1 : repeat + (p.image ? 0 : available.length) };
    });
  const chosen = ranked
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ p }) => p);
  // Long, narrow trousers go between the wide pieces, which gives every sleeve its room.
  const trousers = chosen.filter((p) => p.iconKey === "pants");
  return chosen
    .filter((p) => p.iconKey !== "pants")
    .flatMap((p) => [p, ...trousers.splice(0, 1)])
    .concat(trousers);
}

/** Something to wear with it: other categories first, only what is in stock. */
export function pickRelated(products: ProductVM[], product: ProductVM, limit = 4): ProductVM[] {
  return products
    .filter((p) => p.id !== product.id && p.totalStock > 0)
    .sort((a, b) => Number(a.categoryKey === product.categoryKey) - Number(b.categoryKey === product.categoryKey))
    .slice(0, limit);
}

export type ShopCategory = { key: string; label: string; iconKey: string; image: string | null };

/** Only categories with something behind them; "تخفیف‌ها" only while something is discounted. */
export function shopCategories(
  categories: { key: string; label: string; iconKey: string }[],
  products: ProductVM[]
): ShopCategory[] {
  const photo = (list: ProductVM[]) => list.find((p) => p.image)?.image ?? null;
  return [
    { key: "all", label: "همه", iconKey: "shopping", image: photo([...products].reverse()) },
    ...(products.some((p) => p.isOffer) ? [{ ...OFFERS, image: null }] : []),
    ...categories
      .map((c) => ({ ...c, list: products.filter((p) => p.categoryKey === c.key) }))
      .filter((c) => c.list.length > 0)
      .map(({ key, label, iconKey, list }) => ({ key, label, iconKey, image: photo(list) })),
  ];
}
