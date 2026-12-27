import type { Metadata } from "next";
import { Vazirmatn, Lalezar } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
});

// Headings of the admin only. Without preload the shop's visitors never download it.
const lalezar = Lalezar({
  variable: "--font-lalezar",
  subsets: ["arabic"],
  weight: "400",
  preload: false,
});

const SITE_NAME = "انرژی | پوشاک اورجینال ترکیه";
const SITE_DESCRIPTION = "پوشاک اورجینال ترکیه در ساری. هر چه در سایت می‌بینید، همین حالا در فروشگاه انرژی موجود است.";

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  title: { default: SITE_NAME, template: "%s | انرژی" },
  description: SITE_DESCRIPTION,
  keywords: ["پوشاک اورجینال ترکیه", "خرید لباس ترکیه", "انرژی", "پوشاک مردانه", "هودی", "کاپشن", "تیشرت"],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "انرژی",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${lalezar.variable}`}>
      <body className="antialiased">
        {children}
        <Toaster richColors position="top-center" />
        <Analytics />
      </body>
    </html>
  );
}
