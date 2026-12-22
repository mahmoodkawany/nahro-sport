/** Products page filters ⇄ URL search params. Pure functions (tested in test/catalog.test.ts). */

export const SORTS = [
  { id: "newest", label: "الأحدث" },
  { id: "price_asc", label: "السعر: من الأقل إلى الأعلى" },
  { id: "price_desc", label: "السعر: من الأعلى إلى الأقل" },
  { id: "bestseller", label: "الأكثر مبيعاً" },
] as const;
export type Sort = (typeof SORTS)[number]["id"];

export const PAGE_SIZE = 12;

export type Filters = {
  q: string;
  category: string | null;
  brands: string[];
  sizes: string[];
  color: string | null;
  min: number | null;
  max: number | null;
  inStock: boolean;
  sale: boolean;
  featured: boolean;
  sort: Sort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : (v ?? ""))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
const int = (v: string | string[] | undefined) => {
  const n = Number.parseInt(first(v).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const flag = (v: string | string[] | undefined) => ["1", "true", "yes"].includes(first(v));

export function parseFilters(params: Params): Filters {
  const sort = first(params.sort) as Sort;
  let min = int(params.min);
  let max = int(params.max);
  if (min != null && max != null && min > max) [min, max] = [max, min];
  return {
    q: first(params.q).trim().slice(0, 80),
    category: first(params.category).trim() || null,
    brands: list(params.brand),
    sizes: list(params.size),
    color: first(params.color).trim() || null,
    min,
    max,
    inStock: flag(params.stock),
    sale: flag(params.sale),
    featured: flag(params.featured),
    sort: SORTS.some((s) => s.id === sort) ? sort : "newest",
    page: Math.max(1, Math.min(int(params.page) ?? 1, 1000)),
  };
}

export function filtersToParams(f: Partial<Filters>): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.brands?.length) p.set("brand", f.brands.join(","));
  if (f.sizes?.length) p.set("size", f.sizes.join(","));
  if (f.color) p.set("color", f.color);
  if (f.min != null) p.set("min", String(f.min));
  if (f.max != null) p.set("max", String(f.max));
  if (f.inStock) p.set("stock", "1");
  if (f.sale) p.set("sale", "1");
  if (f.featured) p.set("featured", "1");
  if (f.sort && f.sort !== "newest") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p;
}

export function activeFilterCount(f: Filters, ignoreCategory = false): number {
  return (
    (f.q ? 1 : 0) +
    (!ignoreCategory && f.category ? 1 : 0) +
    f.brands.length +
    f.sizes.length +
    (f.color ? 1 : 0) +
    (f.min != null || f.max != null ? 1 : 0) +
    (f.inStock ? 1 : 0) +
    (f.sale ? 1 : 0) +
    (f.featured ? 1 : 0)
  );
}

/** Text that is safe inside a PostgREST or()/ilike filter. */
export function searchTerm(q: string): string {
  return q.replace(/[,()%*\\:"'.]/g, " ").replace(/\s+/g, " ").trim();
}

export function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push("…");
  out.push(total);
  return out;
}
