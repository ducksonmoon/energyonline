import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductById, getStorefrontData } from "@/lib/queries";
import { isFlashSaleActive } from "@/lib/derived";
import { toProductVM } from "@/lib/productViewModel";
import { pickRelated, shopCategories } from "@/lib/shop";
import { absoluteUrl } from "@/lib/site";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { ProductView } from "@/components/storefront/ProductView";
import { ShopShell } from "@/components/storefront/ShopShell";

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
  const product = await getProductById(id);
  if (!product) return {};

  const description = product.description || `${product.name} — خرید از فروشگاه انرژی`;
  const socialTitle = `${product.name} | انرژی`;
  const image = product.images[0]?.url;

  return {
    title: product.name,
    description,
    alternates: { canonical: absoluteUrl(`/product/${id}`) },
    openGraph: {
      title: socialTitle,
      description,
      url: absoluteUrl(`/product/${id}`),
      type: "website",
      images: image ? [{ url: absoluteUrl(image) }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: image ? [absoluteUrl(image)] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[id]">) {
  const { id } = await params;
  const { settings, categories, products } = await getStorefrontData();
  const flashActive = isFlashSaleActive(settings);
  const productVMs = products.map((p) => toProductVM(p, flashActive));
  const product = productVMs.find((p) => p.id === id);
  if (!product) notFound();
  const related = pickRelated(productVMs, product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || `${product.name} — خرید از فروشگاه انرژی`,
    category: product.catLabel,
    image: product.images.map(absoluteUrl),
    offers: {
      "@type": "Offer",
      priceCurrency: "IRR",
      price: product.price * 10, // stored/displayed in Toman; schema.org offers expect the ISO currency (Rial)
      availability: product.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: absoluteUrl(`/product/${id}`),
    },
  };

  return (
    <ShopShell
      settings={settings}
      categories={shopCategories(categories, productVMs)}
      activeCategory={product.categoryKey}
      buyBar
    >
      { }
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        {/* Keyed, so going from one product to the next starts with no size chosen. */}
        <ProductView key={product.id} product={product} />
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
