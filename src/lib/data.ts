import "server-only";
import { cache } from "react";
import { isConfigured } from "./env";
import { type MenuLink, menuHref } from "./links";
import { createClient } from "./supabase/server";
import type { Banner, Brand, CatalogProduct, Category, Page, PageSection, Settings } from "./types";
import { type Filters, PAGE_SIZE, searchTerm } from "./catalog";

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  store_name: "نهرو سبورت",
  tagline: "قوة الأداء تبدأ من اختيارك",
  logo_url: "/brand/logo.svg",
  logo_white_url: "/brand/logo-white.svg",
  phone: null,
  whatsapp: null,
  email: null,
  address: null,
  map_url: null,
  map_embed_url: null,
  socials: {},
  currency_label: "د.ع",
  accent_color: "#E10600",
  delivery_fee: 0,
  free_delivery_over: null,
  orders_enabled: true,
  footer_about: "",
  footer_show_categories: true,
  copyright: "",
  seo_title: null,
  seo_description: null,
  seo_keywords: null,
  og_image_url: null,
  updated_at: new Date(0).toISOString(),
};

export const getSettings = cache(async (): Promise<Settings> => {
  if (!isConfigured) return DEFAULT_SETTINGS;
  const sb = await createClient();
  const { data } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data ? { ...DEFAULT_SETTINGS, ...(data as Settings), socials: (data.socials as Settings["socials"]) ?? {} } : DEFAULT_SETTINGS;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isConfigured) return [];
  const sb = await createClient();
  const { data } = await sb.from("categories").select("*").eq("is_active", true).order("sort_order").order("name");
  return (data as Category[]) ?? [];
});

export const getBrands = cache(async (): Promise<Brand[]> => {
  if (!isConfigured) return [];
  const sb = await createClient();
  const { data } = await sb.from("brands").select("*").eq("is_active", true).order("sort_order").order("name");
  return (data as Brand[]) ?? [];
});

export type NavLink = { label: string; href: string; newTab: boolean; kind: string };

export const getMenu = cache(async (location: "header" | "footer"): Promise<NavLink[]> => {
  if (!isConfigured) return [];
  const sb = await createClient();
  const [{ data }, { data: extra }] = await Promise.all([
    sb
      .from("menu_items")
      .select("label, link_type, url, open_new_tab, page:pages(kind, slug, status), category:categories(slug, is_active)")
      .eq("location", location)
      .eq("is_visible", true)
      .order("sort_order"),
    // published custom pages marked to appear in this menu
    sb
      .from("pages")
      .select("title, slug, kind, status")
      .eq("status", "published")
      .eq("kind", "custom")
      .eq(location === "header" ? "show_in_header" : "show_in_footer", true)
      .order("created_at"),
  ]);
  const links: NavLink[] = [];
  if (!data && location === "header") {
    return [
      { label: "الرئيسية", href: "/", newTab: false, kind: "home" },
      { label: "المنتجات", href: "/products", newTab: false, kind: "products" },
      { label: "الأقسام", href: "/categories", newTab: false, kind: "categories" },
      { label: "العروض", href: "/products?sale=1", newTab: false, kind: "offers" },
      { label: "من نحن", href: "/about", newTab: false, kind: "about" },
      { label: "تواصل معنا", href: "/contact", newTab: false, kind: "contact" },
    ];
  }
  type Row = MenuLink & { label: string; open_new_tab: boolean };
  for (const r of (data ?? []) as unknown as Row[]) {
    const href = menuHref(r);
    if (href) links.push({ label: r.label, href, newTab: r.open_new_tab, kind: r.link_type });
  }
  for (const p of (extra ?? []) as Pick<Page, "title" | "slug" | "kind" | "status">[]) {
    const href = `/p/${encodeURIComponent(p.slug)}`;
    if (!links.some((l) => l.href === href)) links.push({ label: p.title, href, newTab: false, kind: "page" });
  }
  return links;
});

/** a page with its visible sections; drafts only for signed-in staff when preview is on */
export const getPage = cache(
  async (by: { kind: Page["kind"] } | { slug: string }, preview = false): Promise<{ page: Page; sections: PageSection[] } | null> => {
    if (!isConfigured) return null;
    const sb = await createClient();
    let q = sb.from("pages").select("*");
    q = "kind" in by ? q.eq("kind", by.kind) : q.eq("slug", by.slug).eq("kind", "custom");
    if (!preview) q = q.eq("status", "published");
    const { data: page } = await q.maybeSingle();
    if (!page) return null;
    let sq = sb.from("page_sections").select("*").eq("page_id", page.id).order("sort_order");
    if (!preview) sq = sq.eq("is_visible", true);
    const { data: sections } = await sq;
    return { page: page as Page, sections: (sections as PageSection[]) ?? [] };
  },
);

export const getActiveBanners = cache(async (placement: "home" | "products"): Promise<Banner[]> => {
  if (!isConfigured) return [];
  const sb = await createClient();
  const { data } = await sb.from("banners").select("*").eq("is_active", true).in("placement", [placement, "all"]).order("sort_order");
  const now = Date.now();
  return ((data as Banner[]) ?? []).filter(
    (b) => (!b.starts_at || Date.parse(b.starts_at) <= now) && (!b.ends_at || Date.parse(b.ends_at) > now),
  );
});

export async function getProductsBySource(
  source: "featured" | "latest" | "sale" | "bestseller" | "category",
  limit = 8,
  categoryId?: string | null,
): Promise<CatalogProduct[]> {
  if (!isConfigured) return [];
  const sb = await createClient();
  let q = sb.from("catalog_products").select("*").eq("is_active", true);
  if (source === "featured") q = q.eq("is_featured", true).order("updated_at", { ascending: false });
  else if (source === "sale") q = q.eq("on_sale", true).order("updated_at", { ascending: false });
  else if (source === "bestseller")
    q = q.order("is_bestseller", { ascending: false }).order("sold_count", { ascending: false });
  else if (source === "category") {
    if (!categoryId) return [];
    q = q.eq("category_id", categoryId).order("created_at", { ascending: false });
  } else q = q.order("created_at", { ascending: false });
  const { data } = await q.limit(Math.min(Math.max(limit, 1), 24));
  return (data as CatalogProduct[]) ?? [];
}

export async function searchCatalog(f: Filters, fixedCategory?: string) {
  if (!isConfigured) return { items: [] as CatalogProduct[], total: 0, error: false };
  const sb = await createClient();
  let q = sb.from("catalog_products").select("*", { count: "exact" }).eq("is_active", true);
  const term = searchTerm(f.q);
  if (term) q = q.or(`name.ilike.%${term}%,description.ilike.%${term}%,brand_name.ilike.%${term}%,sku.ilike.%${term}%`);
  const category = fixedCategory ?? f.category;
  if (category) q = q.eq("category_slug", category);
  if (f.brands.length) q = q.in("brand_slug", f.brands);
  if (f.sizes.length) q = q.overlaps("sizes", f.sizes);
  if (f.color) q = q.contains("colors", JSON.stringify([{ name: f.color }]));
  if (f.min != null) q = q.gte("final_price", f.min);
  if (f.max != null) q = q.lte("final_price", f.max);
  if (f.inStock) q = q.gt("stock", 0);
  if (f.sale) q = q.eq("on_sale", true);
  if (f.featured) q = q.eq("is_featured", true);
  switch (f.sort) {
    case "price_asc":
      q = q.order("final_price", { ascending: true });
      break;
    case "price_desc":
      q = q.order("final_price", { ascending: false });
      break;
    case "bestseller":
      q = q.order("sold_count", { ascending: false });
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }
  q = q.order("id");
  const from = (f.page - 1) * PAGE_SIZE;
  const { data, count, error } = await q.range(from, from + PAGE_SIZE - 1);
  return { items: (data as CatalogProduct[]) ?? [], total: count ?? 0, error: Boolean(error) };
}

export type Facets = { sizes: string[]; colors: { name: string; hex: string }[]; min_price: number | null; max_price: number | null };

export const getFacets = cache(async (): Promise<Facets> => {
  const empty: Facets = { sizes: [], colors: [], min_price: null, max_price: null };
  if (!isConfigured) return empty;
  const sb = await createClient();
  const { data } = await sb.rpc("catalog_facets");
  if (!data) return empty;
  const f = data as Facets;
  // the same colour name may come with slightly different shades: keep the first
  const seen = new Set<string>();
  const colors = (f.colors ?? []).filter((c) => c?.name && !seen.has(c.name) && seen.add(c.name));
  return { sizes: sortSizes(f.sizes ?? []), colors, min_price: f.min_price, max_price: f.max_price };
});

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "5XL"];
export function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.toUpperCase());
    const ib = SIZE_ORDER.indexOf(b.toUpperCase());
    if (ia >= 0 && ib >= 0) return ia - ib;
    const na = Number.parseFloat(a);
    const nb = Number.parseFloat(b);
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b, "ar");
  });
}
