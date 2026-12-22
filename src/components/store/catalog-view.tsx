import { ChevronLeft, ChevronRight, PackageSearch, X } from "lucide-react";
import Link from "next/link";
import { activeFilterCount, type Filters, filtersToParams, PAGE_SIZE, pageWindow } from "@/lib/catalog";
import { getBrands, getCategories, getFacets, getSettings, searchCatalog } from "@/lib/data";
import { formatNumber, formatPrice, productCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FilterPanel, SortSelect } from "./filters";
import { ProductGrid } from "./product-card";

export function PageHeader({
  title,
  subtitle,
  crumbs,
  image,
}: {
  title: string;
  subtitle?: string | null;
  crumbs: { label: string; href?: string }[];
  image?: string | null;
}) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      {image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-l from-ink via-ink/70 to-ink/30" />
        </>
      ) : (
        <div className="bg-sweep absolute top-[-60%] left-[-10%] h-[220%] w-[26%] -rotate-[28deg] rounded-[40px] opacity-80" aria-hidden />
      )}
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <nav aria-label="مسار التصفح" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-white/55">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronLeft className="size-3.5" />}
              {c.href ? (
                <Link href={c.href} className="hover:text-white">
                  {c.label}
                </Link>
              ) : (
                <span className="text-white/85">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-base leading-8 text-white/65">{subtitle}</p>}
      </div>
    </section>
  );
}

export async function CatalogView({ filters, basePath, fixedCategory }: { filters: Filters; basePath: string; fixedCategory?: string }) {
  const [settings, categories, brands, facets, result] = await Promise.all([
    getSettings(),
    getCategories(),
    getBrands(),
    getFacets(),
    searchCatalog(filters, fixedCategory),
  ]);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const currency = settings.currency_label;
  const href = (f: Partial<Filters>) => {
    const qs = filtersToParams({ ...filters, ...f }).toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const chips: { label: string; href: string }[] = [];
  if (filters.q) chips.push({ label: `بحث: ${filters.q}`, href: href({ q: "", page: 1 }) });
  if (!fixedCategory && filters.category) {
    const c = categories.find((x) => x.slug === filters.category);
    chips.push({ label: c?.name ?? filters.category, href: href({ category: null, page: 1 }) });
  }
  for (const b of filters.brands)
    chips.push({ label: brands.find((x) => x.slug === b)?.name ?? b, href: href({ brands: filters.brands.filter((x) => x !== b), page: 1 }) });
  for (const s of filters.sizes) chips.push({ label: `مقاس ${s}`, href: href({ sizes: filters.sizes.filter((x) => x !== s), page: 1 }) });
  if (filters.color) chips.push({ label: `لون ${filters.color}`, href: href({ color: null, page: 1 }) });
  if (filters.min != null || filters.max != null)
    chips.push({
      label: `السعر ${filters.min != null ? `من ${formatPrice(filters.min, currency)}` : ""} ${filters.max != null ? `إلى ${formatPrice(filters.max, currency)}` : ""}`.trim(),
      href: href({ min: null, max: null, page: 1 }),
    });
  if (filters.inStock) chips.push({ label: "المتوفر فقط", href: href({ inStock: false, page: 1 }) });
  if (filters.sale) chips.push({ label: "عليه خصم", href: href({ sale: false, page: 1 }) });
  if (filters.featured) chips.push({ label: "المميزة", href: href({ featured: false, page: 1 }) });

  const active = activeFilterCount(filters, Boolean(fixedCategory));
  const clearHref = fixedCategory ? basePath : "/products";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-10">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <FilterPanel
            filters={filters}
            basePath={basePath}
            hideCategory={Boolean(fixedCategory)}
            options={{
              categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
              brands: brands.map((b) => ({ slug: b.slug, name: b.name })),
              sizes: facets.sizes,
              colors: facets.colors,
              minPrice: facets.min_price,
              maxPrice: facets.max_price,
              currency,
            }}
          />
        </div>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-500" aria-live="polite">
              {result.total > 0 ? (
                <>
                  <span className="font-bold text-ink">{productCount(result.total)}</span>
                  {pages > 1 && (
                    <span>
                      {" "}
                      · صفحة <span className="num">{filters.page}</span> من <span className="num">{pages}</span>
                    </span>
                  )}
                </>
              ) : (
                productCount(0)
              )}
            </p>
            <SortSelect filters={filters} basePath={basePath} />
          </div>

          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  scroll={false}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-mist pr-3 pl-2 text-[13px] font-bold transition hover:bg-zinc-200"
                >
                  {c.label}
                  <X className="size-3.5 text-zinc-500" />
                </Link>
              ))}
              {active > 1 && (
                <Link href={clearHref} scroll={false} className="px-2 text-[13px] font-bold text-accent hover:underline">
                  مسح الكل
                </Link>
              )}
            </div>
          )}

          {result.error ? (
            <div className="rounded-3xl bg-red-50 px-6 py-14 text-center text-sm text-red-700">تعذّر تحميل المنتجات. حدّث الصفحة وحاول مجدداً.</div>
          ) : result.items.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
              <span className="grid size-16 place-items-center rounded-2xl bg-mist text-zinc-400">
                <PackageSearch className="size-8" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold">{active > 0 ? "لا توجد منتجات تطابق اختيارك" : "لا توجد منتجات بعد"}</h2>
              <p className="mt-1.5 text-sm text-zinc-500">
                {active > 0 ? "جرّب تغيير الفلاتر أو البحث بكلمة أخرى." : "ستظهر المنتجات هنا فور إضافتها."}
              </p>
              {active > 0 && (
                <Link href={clearHref} className="mt-5 inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-bold text-white hover:bg-accent">
                  إزالة الفلاتر
                </Link>
              )}
            </div>
          ) : (
            <ProductGrid items={result.items} currency={currency} className="lg:grid-cols-3" />
          )}

          {pages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-1.5" aria-label="الصفحات">
              <PageLink href={href({ page: filters.page - 1 })} disabled={filters.page <= 1} label="الصفحة السابقة">
                <ChevronRight className="size-4" />
              </PageLink>
              {pageWindow(filters.page, pages).map((p, i) =>
                p === "…" ? (
                  <span key={`e${i}`} className="px-1 text-zinc-400">
                    …
                  </span>
                ) : (
                  <PageLink key={p} href={href({ page: p })} active={p === filters.page} label={`الصفحة ${p}`}>
                    <span className="num">{formatNumber(p)}</span>
                  </PageLink>
                ),
              )}
              <PageLink href={href({ page: filters.page + 1 })} disabled={filters.page >= pages} label="الصفحة التالية">
                <ChevronLeft className="size-4" />
              </PageLink>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function PageLink({
  href,
  children,
  active,
  disabled,
  label,
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  label: string;
}) {
  const cls = cn(
    "grid h-10 min-w-10 place-items-center rounded-xl px-2 text-sm font-bold transition",
    active ? "bg-ink text-white" : "border border-line hover:border-ink",
    disabled && "pointer-events-none opacity-40",
  );
  if (disabled)
    return (
      <span className={cls} aria-disabled="true" aria-label={label}>
        {children}
      </span>
    );
  return (
    <Link href={href} className={cls} aria-label={label} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}
