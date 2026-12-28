import type { MetadataRoute } from "next";
import { getProductsWithRelations } from "@/lib/queries";
import { productPath } from "@/lib/seo";
import { categoryHref } from "@/lib/shop";
import { absoluteUrl, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Every page Google should know, straight from the catalog: a new product or category is in it at once, a deleted one is gone. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Without the site's own domain there is no address to give.
  if (!SITE_URL) return [];
  const products = await getProductsWithRelations();

  const lastChange = (list: typeof products) =>
    list.length > 0 ? new Date(Math.max(...list.map((p) => p.updatedAt.getTime()))) : undefined;
  const categoryKeys = new Set(products.map((p) => p.category.key));

  return [
    { url: absoluteUrl("/"), lastModified: lastChange(products) },
    ...[...categoryKeys].map((key) => ({
      url: absoluteUrl(categoryHref(key)),
      lastModified: lastChange(products.filter((p) => p.category.key === key)),
    })),
    ...products.map((p) => ({
      url: absoluteUrl(productPath(p.id)),
      lastModified: p.updatedAt,
      images: p.images.map((i) => absoluteUrl(i.url)),
    })),
  ];
}
