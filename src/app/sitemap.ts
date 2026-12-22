import { createClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";
import { isConfigured, SITE_URL, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL || "http://localhost:3000";
  const fixed: MetadataRoute.Sitemap = ["", "/products", "/categories", "/about", "/contact"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "daily",
    priority: p === "" ? 1 : 0.8,
  }));
  if (!isConfigured) return fixed;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const [products, categories, pages] = await Promise.all([
    sb.from("products").select("slug, updated_at").eq("is_active", true).limit(5000),
    sb.from("categories").select("slug").eq("is_active", true),
    sb.from("pages").select("slug, updated_at").eq("status", "published").eq("kind", "custom"),
  ]);
  return [
    ...fixed,
    ...(categories.data ?? []).map((c) => ({ url: `${base}/categories/${encodeURIComponent(c.slug)}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...(products.data ?? []).map((p) => ({ url: `${base}/products/${encodeURIComponent(p.slug)}`, lastModified: p.updated_at, priority: 0.6 })),
    ...(pages.data ?? []).map((p) => ({ url: `${base}/p/${encodeURIComponent(p.slug)}`, lastModified: p.updated_at, priority: 0.4 })),
  ];
}
