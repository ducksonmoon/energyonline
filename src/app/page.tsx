import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { StorefrontApp } from "@/components/storefront/StorefrontApp";
import { isBuild } from "@/lib/db";
import { canonical, storeSchema } from "@/lib/seo";
import { getShop } from "@/lib/shopData";
import { absoluteUrl } from "@/lib/site";

// Cached for up to a minute so a traffic spike hits this render once, not
// once per visitor — admin actions (sales, stock/price edits) already call
// revalidateStorefront on every change, so real updates still show instantly.
// This is just the staleness ceiling for anything that slips through.
export const revalidate = 60;

/** Title and description come from the root layout. Filtered lists (/?cat=…) are the same page to a search engine. */
export function generateMetadata(): Metadata {
  return { alternates: canonical("/") };
}

export default async function Home() {
  // Never seen: the Dockerfile removes it, so that the first visit renders the real page.
  if (isBuild) return null;
  const { settings, texts, categories, products, flashActive } = await getShop();

  return (
    <>
      <JsonLd data={{ "@graph": [storeSchema(settings), { "@type": "WebSite", name: "انرژی", alternateName: "ENERGIE", url: absoluteUrl("/") }] }} />
      <StorefrontApp
        settings={settings}
        texts={texts}
        categories={categories}
        products={products}
        flashActive={flashActive}
      />
    </>
  );
}
