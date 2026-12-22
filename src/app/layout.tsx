import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/tajawal/800.css";
import "@fontsource/tajawal/900.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";
import { getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = s.seo_title || s.store_name;
  const description = s.seo_description || s.tagline;
  return {
    metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
    title: { default: title, template: `%s | ${s.store_name}` },
    description,
    keywords: s.seo_keywords ? s.seo_keywords.split(/[,،]/).map((k) => k.trim()).filter(Boolean) : undefined,
    applicationName: s.store_name,
    openGraph: {
      type: "website",
      locale: "ar_IQ",
      siteName: s.store_name,
      title,
      description,
      images: s.og_image_url ? [{ url: s.og_image_url }] : undefined,
    },
    twitter: { card: s.og_image_url ? "summary_large_image" : "summary", title, description },
  };
}

export const viewport: Viewport = { themeColor: "#0f0f10", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const accent = /^#[0-9a-f]{6}$/i.test(s.accent_color) ? s.accent_color : "#E10600";
  return (
    <html lang="ar" dir="rtl" style={{ "--accent": accent } as CSSProperties}>
      <body className="min-h-dvh">
        {children}
        <Toaster position="top-center" dir="rtl" richColors closeButton toastOptions={{ style: { fontFamily: "Tajawal, sans-serif" } }} />
      </body>
    </html>
  );
}
