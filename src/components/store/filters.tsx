"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { type Filters, filtersToParams, SORTS, type Sort } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type FilterOptions = {
  categories: { slug: string; name: string }[];
  brands: { slug: string; name: string }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  minPrice: number | null;
  maxPrice: number | null;
  currency: string;
};

function useNavigate(basePath: string) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (f: Filters) => {
    const qs = filtersToParams(f).toString();
    start(() => router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
  };
  return { go, pending };
}

export function SortSelect({ filters, basePath }: { filters: Filters; basePath: string }) {
  const { go, pending } = useNavigate(basePath);
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-zinc-500 sm:inline">ترتيب حسب</span>
      <span className="relative">
        <select
          value={filters.sort}
          onChange={(e) => go({ ...filters, sort: e.target.value as Sort, page: 1 })}
          className="h-10 cursor-pointer appearance-none rounded-xl border border-line bg-white pr-3 pl-9 text-sm font-bold focus:border-accent focus:outline-none"
          aria-label="ترتيب المنتجات"
        >
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        {pending ? (
          <Loader2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-accent" />
        ) : (
          <svg className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </span>
    </label>
  );
}

export function FilterPanel({
  filters,
  options,
  basePath,
  hideCategory,
}: {
  filters: Filters;
  options: FilterOptions;
  basePath: string;
  hideCategory?: boolean;
}) {
  const { go, pending } = useNavigate(basePath);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(filters.q);
  const [min, setMin] = useState(filters.min?.toString() ?? "");
  const [max, setMax] = useState(filters.max?.toString() ?? "");

  useEffect(() => {
    setQ(filters.q);
    setMin(filters.min?.toString() ?? "");
    setMax(filters.max?.toString() ?? "");
  }, [filters.q, filters.min, filters.max]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const apply = (patch: Partial<Filters>) => go({ ...filters, ...patch, page: 1 });
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const num = (v: string) => {
    const n = Number.parseInt(v.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(n) ? n : null;
  };

  const body = (
    <div className="space-y-7">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply({ q: q.trim() });
          setOpen(false);
        }}
      >
        <Heading>البحث</Heading>
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="اسم المنتج…"
            className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm focus:border-accent focus:outline-none"
            aria-label="البحث في المنتجات"
          />
          <button className="h-10 rounded-xl bg-ink px-3.5 text-sm font-bold text-white hover:bg-accent">بحث</button>
        </div>
      </form>

      {!hideCategory && options.categories.length > 0 && (
        <div>
          <Heading>القسم</Heading>
          <div className="space-y-1">
            <Option active={!filters.category} onClick={() => apply({ category: null })}>
              كل الأقسام
            </Option>
            {options.categories.map((c) => (
              <Option key={c.slug} active={filters.category === c.slug} onClick={() => apply({ category: c.slug })}>
                {c.name}
              </Option>
            ))}
          </div>
        </div>
      )}

      <div>
        <Heading>السعر ({options.currency})</Heading>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ min: num(min), max: num(max) });
          }}
        >
          <input
            value={min}
            onChange={(e) => setMin(e.target.value)}
            inputMode="numeric"
            placeholder={options.minPrice != null ? formatNumber(options.minPrice) : "من"}
            className="num h-10 w-full min-w-0 rounded-xl border border-line px-3 text-sm focus:border-accent focus:outline-none"
            aria-label="أقل سعر"
          />
          <span className="text-zinc-400">–</span>
          <input
            value={max}
            onChange={(e) => setMax(e.target.value)}
            inputMode="numeric"
            placeholder={options.maxPrice != null ? formatNumber(options.maxPrice) : "إلى"}
            className="num h-10 w-full min-w-0 rounded-xl border border-line px-3 text-sm focus:border-accent focus:outline-none"
            aria-label="أعلى سعر"
          />
          <button className="h-10 shrink-0 rounded-xl border border-line px-3 text-sm font-bold hover:border-ink">تطبيق</button>
        </form>
      </div>

      <div className="space-y-3">
        <Toggle checked={filters.inStock} onChange={(v) => apply({ inStock: v })} label="المتوفر فقط" />
        <Toggle checked={filters.sale} onChange={(v) => apply({ sale: v })} label="عليه خصم" />
      </div>

      {options.brands.length > 0 && (
        <div>
          <Heading>العلامة التجارية</Heading>
          <div className="space-y-1">
            {options.brands.map((b) => (
              <label key={b.slug} className="flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-mist">
                <input
                  type="checkbox"
                  checked={filters.brands.includes(b.slug)}
                  onChange={() => apply({ brands: toggle(filters.brands, b.slug) })}
                  className="size-4 accent-[var(--accent)]"
                />
                {b.name}
              </label>
            ))}
          </div>
        </div>
      )}

      {options.sizes.length > 0 && (
        <div>
          <Heading>المقاس</Heading>
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((s) => {
              const on = filters.sizes.includes(s);
              return (
                <button
                  key={s}
                  onClick={() => apply({ sizes: toggle(filters.sizes, s) })}
                  className={cn(
                    "h-9 min-w-11 rounded-xl border px-3 text-sm font-bold transition",
                    on ? "border-ink bg-ink text-white" : "border-line hover:border-ink",
                  )}
                  aria-pressed={on}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {options.colors.length > 0 && (
        <div>
          <Heading>اللون</Heading>
          <div className="flex flex-wrap gap-2.5">
            {options.colors.map((c) => {
              const on = filters.color === c.name;
              return (
                <button
                  key={c.name}
                  onClick={() => apply({ color: on ? null : c.name })}
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={on}
                  className={cn(
                    "grid size-9 place-items-center rounded-full border-2 transition",
                    on ? "border-ink" : "border-transparent hover:border-zinc-300",
                  )}
                >
                  <span className="grid size-7 place-items-center rounded-full ring-1 ring-black/10" style={{ background: c.hex }}>
                    {on && <Check className="size-4 text-white mix-blend-difference" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-10 items-center gap-2 rounded-xl border border-line px-3.5 text-sm font-bold lg:hidden"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <SlidersHorizontal className="size-4" />}
        الفلاتر
      </button>

      <aside className={cn("hidden lg:block", pending && "opacity-70 transition-opacity")} aria-label="فلاتر المنتجات">
        {body}
      </aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-ink/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-[28px] bg-white lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 320 }}
              role="dialog"
              aria-label="الفلاتر"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-lg font-extrabold">الفلاتر</h2>
                <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-xl hover:bg-mist" aria-label="إغلاق">
                  <X className="size-5" />
                </button>
              </div>
              <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5">{body}</div>
              <div className="border-t border-line p-4">
                <button onClick={() => setOpen(false)} className="bg-sweep flex h-12 w-full items-center justify-center gap-2 rounded-2xl font-bold text-white">
                  {pending && <Loader2 className="size-4 animate-spin" />}
                  عرض النتائج
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 text-sm font-extrabold">{children}</h3>;
}

function Option({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-right text-sm transition",
        active ? "bg-accent-soft font-bold text-accent" : "hover:bg-mist",
      )}
      aria-pressed={active}
    >
      {children}
      {active && <Check className="size-4" />}
    </button>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm font-bold">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative inline-flex h-6 w-11 items-center rounded-full transition-colors", checked ? "bg-accent" : "bg-zinc-300")}
      >
        <span className={cn("inline-block size-5 rounded-full bg-white shadow transition-transform", checked ? "-translate-x-[22px]" : "-translate-x-0.5")} />
      </button>
    </label>
  );
}
