import Link from "next/link";
import { discountPercent, formatPrice } from "@/lib/format";
import type { CatalogProduct } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuickAdd } from "./quick-add";

export function ProductCard({ p, currency, className }: { p: CatalogProduct; currency: string; className?: string }) {
  const off = p.on_sale ? discountPercent(p.price, p.final_price) : 0;
  const out = p.stock <= 0;
  const needsChoice = p.sizes.length > 0 || p.colors.length > 0;
  const href = `/products/${encodeURIComponent(p.slug)}`;
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden rounded-3xl bg-mist">
        {p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.image_url}
            alt={p.name}
            loading="lazy"
            className={cn("size-full object-cover transition duration-500 group-hover:scale-[1.04]", out && "opacity-60 grayscale")}
          />
        ) : (
          <div className="grid size-full place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.svg" alt="" className="w-1/3 opacity-15 grayscale" />
          </div>
        )}
        <div className="absolute top-3 right-3 flex flex-col items-start gap-1.5">
          {off > 0 && !out && <span className="bg-sweep num rounded-full px-2.5 py-1 text-xs font-extrabold text-white">-{off}%</span>}
          {out && <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">نفدت الكمية</span>}
          {!out && p.is_bestseller && <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-ink backdrop-blur">الأكثر مبيعاً</span>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-3.5">
        {(p.brand_name || p.category_name) && (
          <p className="mb-1 truncate text-xs font-medium text-zinc-500">{p.brand_name || p.category_name}</p>
        )}
        <h3 className="line-clamp-2 text-[15px] leading-6 font-bold">
          <Link href={href} className="hover:text-accent">
            {p.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className={cn("text-base font-extrabold", off > 0 && "text-accent")}>{formatPrice(p.final_price, currency)}</span>
            {p.on_sale && <span className="text-xs text-zinc-400 line-through">{formatPrice(p.price, currency)}</span>}
          </div>
          {!out && (
            <QuickAdd
              needsChoice={needsChoice}
              href={href}
              line={{ product_id: p.id, slug: p.slug, name: p.name, image_url: p.image_url, price: p.final_price, stock: p.stock }}
            />
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, currency, className }: { items: CatalogProduct[]; currency: string; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4", className)}>
      {items.map((p) => (
        <ProductCard key={p.id} p={p} currency={currency} />
      ))}
    </div>
  );
}
