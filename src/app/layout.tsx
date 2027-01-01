import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { isBuild } from "@/lib/db";
import { getStoreSettings } from "@/lib/queries";
import { sharedOpenGraph, shareImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  if (isBuild) return { title: "انرژی" };
  const { siteTitle, siteDescription, googleVerification } = await getStoreSettings();
  const images = shareImage(null);
  return {
    metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
    title: { default: siteTitle, template: "%s | انرژی" },
    description: siteDescription,
    applicationName: "انرژی",
    verification: googleVerification ? { google: googleVerification } : undefined,
    // Lets a result carry a full-size photo and as much text as fits.
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: { ...sharedOpenGraph, title: siteTitle, description: siteDescription, images },
    twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription, images },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
