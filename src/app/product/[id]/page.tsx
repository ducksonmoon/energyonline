import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { ProductView } from "@/components/storefront/ProductView";
import { ShopShell } from "@/components/storefront/ShopShell";
import {
  breadcrumbSchema,
  canonical,
  productDescription,
  productPath,
  productSchema,
  productTitle,
  sharedOpenGraph,
  shareImage,
} from "@/lib/seo";
import { categoryHref, pickRelated } from "@/lib/shop";
import { getShop } from "@/lib/shopData";
import { absoluteUrl } from "@/lib/site";

// Same reasoning as the homepage — cached for up to a minute, invalidated
// instantly on real changes via revalidateStorefront in the admin's actions.
export const revalidate = 60;

// Without this Next.js renders the page anew for every visitor in spite of
// `revalidate`. Nothing is built ahead; each page is cached on its first visit.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = (await getShop()).products.find((p) => p.id === id);
  if (!product) return {};

  const title = productTitle(product);
  const description = productDescription(product);
  const path = productPath(id);
  return {
    title,
    description,
    alternates: canonical(path),
    openGraph: { ...sharedOpenGraph, title, description, url: absoluteUrl(path), images: shareImage(product.image) },
    twitter: { card: "summary_large_image", title, description, images: shareImage(product.image) },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[id]">) {
  const { id } = await params;
  const { settings, texts, categories, products } = await getShop();
  const product = products.find((p) => p.id === id);
  if (!product) notFound();
  const related = pickRelated(products, product);

  return (
    <ShopShell
      settings={settings}
      texts={texts}
      categories={categories}
      activeCategory={product.categoryKey}
      buyBar
    >
      <JsonLd data={productSchema(product, settings.salesPaused)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "فروشگاه", path: "/" },
          { name: product.catLabel, path: categoryHref(product.categoryKey) },
          { name: product.name, path: productPath(id) },
        ])}
      />
      <main>
        {/* Keyed, so going from one product to the next starts with no size chosen. */}
        <ProductView key={product.id} product={product} facts={texts.facts} sizeGuide={texts.sizeGuide} />
        {related.length > 0 && (
          <section className="shop-wrap pb-11 lg:pb-[88px] lg:pt-[72px]">
            <h2 className="mb-3.5 text-xl font-extrabold leading-normal lg:mb-5 lg:text-[26px]">بیشتر ببینید</h2>
            <ProductGrid products={related} />
          </section>
        )}
      </main>
    </ShopShell>
  );
}
