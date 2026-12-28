import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=15552000" },
];

type Tracker = { script: string; img: string; connect: string };

/**
 * What the trackers in src/components/Analytics.tsx need, each only when its ID is set.
 * Google: https://developers.google.com/tag-platform/security/guides/csp ("without any Ads features").
 * Clarity: https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp
 */
const trackers: Tracker[] = [];
if (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) {
  trackers.push({
    script: "https://www.googletagmanager.com",
    img: "https://www.googletagmanager.com https://*.google-analytics.com",
    connect: "https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com",
  });
}
if (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID) {
  trackers.push({
    script: "https://*.clarity.ms",
    img: "https://*.clarity.ms https://c.bing.com",
    connect: "https://*.clarity.ms https://c.bing.com",
  });
}

function contentSecurityPolicy(allowed: Tracker[]) {
  const value = [
    ["default-src 'self'"],
    ["script-src 'self' 'unsafe-inline'", ...allowed.map((t) => t.script)],
    ["style-src 'self' 'unsafe-inline'"],
    // blob: is needed for the admin product form's local image previews
    // (URL.createObjectURL), not just remote product photos.
    ["img-src 'self' data: blob: https://*.arvanstorage.ir", ...allowed.map((t) => t.img)],
    ["font-src 'self' data:"],
    ["connect-src 'self'", ...allowed.map((t) => t.connect)],
    // The footer's embedded store-location map is a Google Maps iframe.
    ["frame-src https://www.google.com"],
    ["frame-ancestors 'self'"],
  ]
    .map((directive) => directive.join(" "))
    .join("; ");
  return { key: "Content-Security-Policy", value };
}

const nextConfig: NextConfig = {
  images: {
    // Product photos live in ArvanCloud object storage (not the local
    // filesystem) — see src/lib/storage.ts. Covers both virtual-hosted
    // style (bucket.s3.<region>.arvanstorage.ir) and any custom domain
    // pointed at the bucket.
    remotePatterns: [{ protocol: "https", hostname: "*.arvanstorage.ir" }],
    // Next 16 only serves quality 75 unless the values it may be asked for
    // are explicitly allow-listed here. Product photos opt into 90 (see the
    // `quality` prop on their <Image> tags) for sharper detail than the
    // default; everything else keeps 75.
    qualities: [75, 90],
  },
  experimental: {
    serverActions: {
      // Next.js's own default here is 1MB, well under the 5MB-per-photo
      // limit the product form already validates and advertises to
      // admins — any real photo over ~1MB was hitting this framework-level
      // cap and crashing with a raw 500 before the product action (and its
      // own validation/error handling) ever ran. Sized for a handful of
      // full-size photos in one save, matching nginx's client_max_body_size
      // for /admin/.
      bodySizeLimit: "20mb",
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: [...securityHeaders, contentSecurityPolicy(trackers)] },
      // The admin panel loads no trackers. The last matching header wins, so its policy stays closed.
      { source: "/admin/:path*", headers: [contentSecurityPolicy([])] },
    ];
  },
};

export default nextConfig;
