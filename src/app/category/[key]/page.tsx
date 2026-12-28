import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { CategoryRow } from "@/components/storefront/CategoryRow";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { ShopShell } from "@/components/storefront/ShopShell";
import {
  breadcrumbSchema,
  canonical,
  categoryDescription,
  categoryTitle,
  sharedOpenGraph,
  shareImage,
} from "@/lib/seo";
import { categoryHref, DEFAULT_QUERY, listProducts, OFFERS } from "@/lib/shop";
import { getShop } from "@/lib/shopData";
import { absoluteUrl } from "@/lib/site";

// Cached like the product pages, see there.
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

async function getCategoryPage(params: Promise<{ key: string }>) {
  const { key } = await params;
  const shop = await getShop();
  const category = key === OFFERS.key ? OFFERS : shop.allCategories.find((c) => c.key === key);
  if (!category) return null;
  const products = listProducts(shop.products, { ...DEFAULT_QUERY, category: key }, []);
  return {
    ...shop,
    products,
    key,
    label: category.label,
    title: key === OFFERS.key ? "تخفیف پوشاک اورجینال ترکیه" : categoryTitle(category.label),
  };
}

export async function generateMetadata({ params }: PageProps<"/category/[key]">): Promise<Metadata> {
  const page = await getCategoryPage(params);
  if (!page) return {};

  const { title, label, products, key } = page;
  const description = categoryDescription(label, products);
  const path = categoryHref(key);
  const images = shareImage(products.find((p) => p.image)?.image ?? null);
  return {
    title,
    description,
    alternates: canonical(path),
    // An empty list is nothing to find. It opens to search engines by itself with the first product.
    robots: products.length === 0 ? { index: false, follow: true } : undefined,
    openGraph: { ...sharedOpenGraph, title, description, url: absoluteUrl(path), images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[key]">) {
  const page = await getCategoryPage(params);
  if (!page) notFound();
  const { settings, texts, categories, products, key, label, title } = page;

  return (
    <ShopShell settings={settings} texts={texts} categories={categories} activeCategory={key}>
      <JsonLd
        data={breadcrumbSchema([
          { name: "فروشگاه", path: "/" },
          { name: label, path: categoryHref(key) },
        ])}
      />
      <main className="pb-11 lg:pb-[88px]">
        <CategoryRow categories={categories} active={key} />
        <div className="shop-wrap">
          <div className="pb-4 pt-5 lg:pb-7 lg:pt-10">
            <h1 className="text-xl font-extrabold leading-[1.6] lg:text-[32px] lg:leading-normal">{title}</h1>
            <p className="max-w-[62ch] text-sm leading-[1.9] text-ink-mid lg:text-[15px]">
              {categoryDescription(label, products)}
            </p>
          </div>
          {products.length > 0 && (
            <ProductGrid
              products={products}
              density={products.length <= 3 ? "few" : settings.gridDensity === "compact" ? "compact" : "comfortable"}
              eager={2}
            />
          )}
          <Link
            href="/#products"
            className="mt-8 inline-flex h-12 items-center rounded-shop border border-ink px-5 font-bold lg:mt-12"
          >
            همه محصولات
          </Link>
        </div>
      </main>
    </ShopShell>
  );
}
