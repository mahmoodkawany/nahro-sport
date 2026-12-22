import type { LinkType, Page } from "./types";

export function pageHref(page: Pick<Page, "kind" | "slug">): string {
  switch (page.kind) {
    case "home":
      return "/";
    case "about":
      return "/about";
    case "contact":
      return "/contact";
    default:
      return `/p/${encodeURIComponent(page.slug)}`;
  }
}

export type MenuLink = {
  link_type: LinkType;
  url: string | null;
  page?: Pick<Page, "kind" | "slug" | "status"> | null;
  category?: { slug: string; is_active?: boolean } | null;
};

/** Where a menu entry points to, or null when its target no longer exists / is unpublished. */
export function menuHref(item: MenuLink): string | null {
  switch (item.link_type) {
    case "home":
      return "/";
    case "products":
      return "/products";
    case "categories":
      return "/categories";
    case "about":
      return "/about";
    case "contact":
      return "/contact";
    case "offers":
      return "/products?sale=1";
    case "page":
      return item.page && item.page.status === "published" ? pageHref(item.page) : null;
    case "category":
      return item.category && item.category.is_active !== false
        ? `/categories/${encodeURIComponent(item.category.slug)}`
        : null;
    case "url":
      return item.url && /^(https?:\/\/|\/|mailto:|tel:)/i.test(item.url) ? item.url : null;
  }
}

export const LINK_TYPE_LABELS: Record<LinkType, string> = {
  home: "الرئيسية",
  products: "كل المنتجات",
  categories: "الأقسام",
  offers: "العروض",
  about: "من نحن",
  contact: "تواصل معنا",
  page: "صفحة",
  category: "قسم",
  url: "رابط مخصص",
};

export function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
