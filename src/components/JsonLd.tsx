import { jsonLd } from "@/lib/seo";

/** Tells search engines in their own format what the page shows. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
