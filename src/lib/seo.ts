import type { StoreSettings } from "@/generated/prisma";
import { colorPhotos, type ProductColor } from "@/lib/colors";
import { formatToman, toFa } from "@/lib/format";
import { instagramUrl, telegramUrl } from "@/lib/order";
import type { ProductVM } from "@/lib/productViewModel";
import { productHref } from "@/lib/shop";
import { absoluteUrl, SITE_URL } from "@/lib/site";
import { formatSize } from "@/lib/sizes";

/** Search engines show roughly this much of a description. */
const DESCRIPTION_LENGTH = 160;
/** A shorter description says too little about a product to be found by it. */
export const MIN_DESCRIPTION = 40;

export const productPath = (id: string) => productHref(id);

/** A canonical address is only right with the site's real domain; without one it is left out. */
export function canonical(path: string): { canonical: string } | undefined {
  return SITE_URL ? { canonical: absoluteUrl(path) } : undefined;
}

/** Next.js replaces a parent's openGraph as a whole, so every page repeats these. */
export const sharedOpenGraph = { type: "website", locale: "fa_IR", siteName: "انرژی" } as const;

/** The picture of a shared link: the page's own photo, or the shop's logo card. Left out without a domain, where no one could load it. */
export function shareImage(photo: string | null): { url: string; alt?: string }[] | undefined {
  return SITE_URL ? [{ url: absoluteUrl(photo ?? "/brand/share.png") }] : undefined;
}

/** Cuts at a word, so a result never ends in half of one. */
function shorten(text: string, length: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= length) return line;
  return `${line.slice(0, line.lastIndexOf(" ", length - 1)).replace(/[،.؛:\s]+$/, "")}…`;
}

type SeoProduct = Pick<ProductVM, "name" | "description" | "price" | "sizes" | "catLabel"> & {
  colors: Pick<ProductColor, "name" | "totalStock">[];
};

export function productTitle(product: Pick<ProductVM, "name">): string {
  return `خرید ${product.name}`;
}

/** Price, colors and sizes come first in line for the space: they are what makes someone click, and they are always true. */
export function productDescription({ description, price, sizes, colors }: SeoProduct): string {
  const inStock = sizes.filter((s) => s.stock > 0).map((s) => formatSize(s.size));
  const names = colors.flatMap((c) => (c.name && c.totalStock > 0 ? c.name : []));
  const facts = [
    price > 0 && `قیمت ${formatToman(price)}.`,
    names.length > 0 && `${names.length > 1 ? "رنگ‌ها" : "رنگ"}: ${names.join("، ")}.`,
    inStock.length > 0 ? `سایزهای موجود: ${inStock.join("، ")}.` : "فعلاً ناموجود.",
  ]
    .filter(Boolean)
    .join(" ");
  const own = shorten(description || "پوشاک از فروشگاه انرژی.", DESCRIPTION_LENGTH - facts.length);
  return `${own}${/[.!؟…]$/.test(own) ? "" : "."} ${facts}`;
}

export function categoryTitle(label: string): string {
  return `خرید ${label}`;
}

export function categoryDescription(label: string, products: ProductVM[]): string {
  const available = products.filter((p) => p.totalStock > 0);
  if (available.length === 0) return `${label} در فروشگاه انرژی. فعلاً مدلی موجود نیست.`;
  const from = Math.min(...available.map((p) => p.price));
  return `${toFa(available.length)} مدل ${label}، از ${formatToman(from)}. موجودی واقعی فروشگاه انرژی با سایز دقیق.`;
}

/** For a <script type="application/ld+json">. The text comes from the admin, so it must not be able to close the tag. */
export function jsonLd(data: object): string {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
}

/** One entry for a product, or a group with an entry for each of its colors. */
export function productSchema(product: ProductVM, salesPaused: boolean) {
  const shared = {
    description: product.description || productDescription(product),
    category: product.catLabel,
  };
  const offer = (path: string, inStock: boolean) => ({
    "@type": "Offer",
    url: absoluteUrl(path),
    // Prices are kept in Toman; schema.org wants the ISO currency, the Rial.
    price: product.price * 10,
    priceCurrency: "IRR",
    itemCondition: "https://schema.org/NewCondition",
    availability: `https://schema.org/${inStock ? (salesPaused ? "InStoreOnly" : "InStock") : "OutOfStock"}`,
    seller: { "@type": "Organization", name: "انرژی" },
  });

  if (product.colors.length > 1) {
    return {
      "@type": "ProductGroup",
      name: product.name,
      ...shared,
      productGroupID: product.id,
      url: absoluteUrl(productPath(product.id)),
      variesBy: ["https://schema.org/color"],
      hasVariant: product.colors.map((c) => ({
        "@type": "Product",
        name: `${product.name} ${c.name}`,
        sku: `${product.id}-${c.id}`,
        color: c.name,
        image: colorPhotos(product.colors, c).photos.map(absoluteUrl),
        offers: offer(productHref(product.id, c.name), c.totalStock > 0),
      })),
    };
  }
  return {
    "@type": "Product",
    name: product.name,
    ...shared,
    sku: product.id,
    color: product.colors[0].name || undefined,
    image: product.images.map(absoluteUrl),
    offers: offer(productPath(product.id), product.totalStock > 0),
  };
}

export function breadcrumbSchema(steps: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: steps.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: absoluteUrl(step.path),
    })),
  };
}

const DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** "۱۰ تا ۲۱" or "10:30 تا 21" as opening times. Hours are free text, so anything else is left out. */
export function parseHours(text: string): { opens: string; closes: string } | null {
  const latin = text.replace(/[۰-۹]/g, (d) => String(DIGITS.indexOf(d)));
  const match = /^\D*(\d{1,2})(?:[:٫.](\d{2}))?\s*(?:تا|-|–)\s*(\d{1,2})(?:[:٫.](\d{2}))?\D*$/.exec(latin);
  if (!match) return null;
  const [, h1, m1 = "00", h2, m2 = "00"] = match;
  if (Number(h1) > 23 || Number(h2) > 24 || Number(h1) >= Number(h2)) return null;
  return { opens: `${h1.padStart(2, "0")}:${m1}`, closes: h2 === "24" ? "23:59" : `${h2.padStart(2, "0")}:${m2}` };
}

export function storeSchema(settings: StoreSettings) {
  const days: [string[], string][] = [
    [["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"], settings.hoursWeekday],
    [["Thursday"], settings.hoursThursday],
    [["Friday"], settings.hoursFriday],
  ];
  return {
    "@type": "ClothingStore",
    name: "انرژی",
    alternateName: "ENERGIE",
    url: absoluteUrl("/"),
    image: absoluteUrl("/brand/share.png"),
    logo: absoluteUrl("/brand/energie-logo-dark.png"),
    telephone: settings.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressLocality: settings.city,
      addressCountry: "IR",
    },
    geo: { "@type": "GeoCoordinates", latitude: settings.mapLat, longitude: settings.mapLng },
    hasMap: settings.mapUrl,
    openingHoursSpecification: days.flatMap(([dayOfWeek, text]) => {
      const hours = parseHours(text);
      return hours ? [{ "@type": "OpeningHoursSpecification", dayOfWeek, ...hours }] : [];
    }),
    sameAs: [instagramUrl(settings.instagramHandle), telegramUrl(settings.telegramHandle)],
  };
}

/** Accepts the code alone or the whole <meta> tag, which is what Search Console offers to copy. */
export function verificationCode(input: string): string | null {
  const code = (/content=["']([^"']+)["']/.exec(input)?.[1] ?? input).trim();
  return code === "" || /^[\w-]{20,100}$/.test(code) ? code : null;
}
