import { describe, expect, it } from "vitest";
import { activeFilterCount, filtersToParams, pageWindow, parseFilters, searchTerm } from "@/lib/catalog";
import { arabicError } from "@/lib/errors";
import { discountPercent, formatPrice, productCount } from "@/lib/format";
import { menuHref, pageHref } from "@/lib/links";
import { defaultSectionData, sectionImagePaths } from "@/lib/sections";
import { isValidSlug, slugify } from "@/lib/slug";
import { whatsappLink, whatsappNumber } from "@/lib/whatsapp";

describe("catalog filters", () => {
  it("parses and round-trips the URL", () => {
    const f = parseFilters({ q: " حذاء ", category: "shoes", brand: "nike,adidas", size: "42", color: "أسود", min: "50000", max: "10000", stock: "1", sale: "1", sort: "price_asc", page: "3" });
    expect(f).toMatchObject({ q: "حذاء", category: "shoes", brands: ["nike", "adidas"], sizes: ["42"], color: "أسود", min: 10000, max: 50000, inStock: true, sale: true, sort: "price_asc", page: 3 });
    expect(parseFilters(Object.fromEntries(filtersToParams(f)))).toEqual(f);
  });
  it("falls back on bad input", () => {
    const f = parseFilters({ sort: "evil", page: "-4", min: "abc" });
    expect(f.sort).toBe("newest");
    expect(f.page).toBe(4);
    expect(f.min).toBeNull();
    expect(activeFilterCount(f)).toBe(0);
  });
  it("cleans search text for PostgREST filters", () => {
    expect(searchTerm("a,b(c)%*:d")).toBe("a b c d");
  });
  it("builds a short page list", () => {
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(6, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
  });
});

describe("formatting", () => {
  it("formats Iraqi dinar prices", () => {
    expect(formatPrice(25000)).toBe("25,000 د.ع");
    expect(formatPrice(null)).toBe("");
  });
  it("computes discounts without over-promising", () => {
    expect(discountPercent(30000, 20000)).toBe(33);
    expect(discountPercent(30000, 30000)).toBe(0);
  });
  it("uses Arabic counting", () => {
    expect(productCount(1)).toBe("منتج واحد");
    expect(productCount(2)).toBe("منتجان");
    expect(productCount(5)).toBe("5 منتجات");
    expect(productCount(12)).toBe("12 منتجاً");
  });
});

describe("slugs", () => {
  it("keeps Arabic and removes unsafe characters", () => {
    expect(slugify("سياسة الاستبدال!")).toBe("سياسة-الاستبدال");
    expect(slugify("Nike Air Max 90")).toBe("nike-air-max-90");
    expect(isValidSlug("run-shoe")).toBe(true);
    expect(isValidSlug("a/b")).toBe(false);
  });
});

describe("whatsapp", () => {
  it("normalises Iraqi numbers", () => {
    expect(whatsappNumber("0770 123 4567")).toBe("9647701234567");
    expect(whatsappNumber("+964 770 123 4567")).toBe("9647701234567");
    expect(whatsappNumber("7701234567")).toBe("9647701234567");
    expect(whatsappNumber("12")).toBeNull();
    expect(whatsappLink("07701234567", "مرحبا")).toBe("https://wa.me/9647701234567?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");
  });
});

describe("links", () => {
  it("resolves menu targets", () => {
    expect(menuHref({ link_type: "offers", url: null })).toBe("/products?sale=1");
    expect(menuHref({ link_type: "page", url: null, page: { kind: "custom", slug: "x", status: "draft" } })).toBeNull();
    expect(menuHref({ link_type: "page", url: null, page: { kind: "about", slug: "about", status: "published" } })).toBe("/about");
    expect(menuHref({ link_type: "url", url: "javascript:alert(1)" })).toBeNull();
    expect(pageHref({ kind: "custom", slug: "سياسة" })).toBe("/p/%D8%B3%D9%8A%D8%A7%D8%B3%D8%A9");
  });
});

describe("sections", () => {
  it("gives independent defaults and finds stored pictures", () => {
    const a = defaultSectionData("cards");
    a.items.push({ title: "x" });
    expect(defaultSectionData("cards").items).toHaveLength(0);
    expect(sectionImagePaths({ image_path: "p/a.webp", items: [{ image_path: "p/b.webp" }, { path: "p/c.webp" }] })).toEqual(["p/a.webp", "p/b.webp", "p/c.webp"]);
  });
});

describe("errors", () => {
  it("maps database errors to Arabic", () => {
    expect(arabicError({ message: "out_of_stock:حذاء جري" })).toContain("حذاء جري");
    expect(arabicError({ message: 'duplicate key value violates unique constraint "products_slug_key"' })).toContain("الرابط");
    expect(arabicError({ message: "Invalid login credentials" })).toContain("كلمة المرور");
    expect(arabicError(null)).toContain("خطأ");
  });
});
