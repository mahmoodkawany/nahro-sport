import { BadgeCheck, ChevronLeft, PackageCheck, PackageX, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/store/product-card";
import { ProductGallery } from "@/components/store/product-gallery";
import { PurchasePanel } from "@/components/store/purchase-panel";
import { Paragraphs } from "@/components/store/sections/common";
import { getSettings } from "@/lib/data";
import { isConfigured, SITE_URL } from "@/lib/env";
import { discountPercent, formatDate, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { CatalogProduct, ProductImage } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  if (!isConfigured) return null;
  const sb = await createClient();
  const { data } = await sb.from("catalog_products").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (!data) return null;
  const p = data as CatalogProduct;
  const [{ data: images }, { data: similar }] = await Promise.all([
    sb.from("product_images").select("*").eq("product_id", p.id).order("is_primary", { ascending: false }).order("sort_order"),
    p.category_id
      ? sb
          .from("catalog_products")
          .select("*")
          .eq("is_active", true)
          .eq("category_id", p.category_id)
          .neq("id", p.id)
          .order("stock", { ascending: false })
          .order("sold_count", { ascending: false })
          .limit(4)
      : sb.from("catalog_products").select("*").eq("is_active", true).neq("id", p.id).order("created_at", { ascending: false }).limit(4),
  ]);
  return { p, images: ((images as ProductImage[]) ?? []).map((i) => i.url), similar: (similar as CatalogProduct[]) ?? [] };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(decodeURIComponent((await params).slug));
  if (!r) return { title: "المنتج غير موجود" };
  const desc = r.p.description.replace(/\s+/g, " ").slice(0, 160) || `${r.p.name} من ${r.p.category_name ?? "متجرنا"}`;
  return {
    title: r.p.name,
    description: desc,
    openGraph: { title: r.p.name, description: desc, images: r.images.length ? [{ url: r.images[0] }] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const slug = decodeURIComponent((await params).slug);
  const [r, settings] = await Promise.all([load(slug), getSettings()]);
  if (!r) notFound();
  const { p, images, similar } = r;
  const currency = settings.currency_label;
  const off = p.on_sale ? discountPercent(p.price, p.final_price) : 0;
  const out = p.stock <= 0;
  const url = `${SITE_URL}/products/${encodeURIComponent(p.slug)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description || undefined,
    image: images,
    sku: p.sku ?? undefined,
    brand: p.brand_name ? { "@type": "Brand", name: p.brand_name } : undefined,
    category: p.category_name ?? undefined,
    offers: {
      "@type": "Offer",
      price: p.final_price,
      priceCurrency: "IQD",
      availability: out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: SITE_URL ? url : undefined,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
        <nav aria-label="مسار التصفح" className="mb-6 flex flex-wrap items-center gap-1.5 text-[13px] text-zinc-500">
          <Link href="/" className="hover:text-ink">
            الرئيسية
          </Link>
          <ChevronLeft className="size-3.5" />
          <Link href="/products" className="hover:text-ink">
            المنتجات
          </Link>
          {p.category_slug && (
            <>
              <ChevronLeft className="size-3.5" />
              <Link href={`/categories/${encodeURIComponent(p.category_slug)}`} className="hover:text-ink">
                {p.category_name}
              </Link>
            </>
          )}
          <ChevronLeft className="size-3.5" />
          <span className="line-clamp-1 text-ink">{p.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <ProductGallery
            images={images}
            name={p.name}
            badge={
              off > 0 && !out ? (
                <span className="bg-sweep num absolute top-4 right-4 rounded-full px-3 py-1.5 text-sm font-extrabold text-white">-{off}%</span>
              ) : null
            }
          />

          <div className="lg:py-2">
            <div className="flex flex-wrap items-center gap-2">
              {p.brand_name && (
                <Link
                  href={`/products?brand=${encodeURIComponent(p.brand_slug ?? "")}`}
                  className="rounded-full bg-mist px-3 py-1 text-xs font-bold hover:bg-zinc-200"
                >
                  {p.brand_name}
                </Link>
              )}
              {p.is_bestseller && <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">الأكثر مبيعاً</span>}
            </div>
            <h1 className="mt-3 text-3xl leading-tight font-black tracking-tight sm:text-4xl">{p.name}</h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className={off > 0 ? "text-3xl font-black text-accent" : "text-3xl font-black"}>{formatPrice(p.final_price, currency)}</span>
              {p.on_sale && <span className="text-lg text-zinc-400 line-through">{formatPrice(p.price, currency)}</span>}
              {off > 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-extrabold text-accent">
                  وفّر {formatPrice(p.price - p.final_price, currency)}
                </span>
              )}
            </div>
            {p.on_sale && p.sale_ends_at && <p className="mt-2 text-xs font-bold text-amber-700">العرض ساري حتى {formatDate(p.sale_ends_at)}</p>}

            <div className="mt-4 flex items-center gap-2 text-sm font-bold">
              {out ? (
                <span className="flex items-center gap-1.5 text-red-600">
                  <PackageX className="size-4.5" /> نفدت الكمية
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-emerald-600">
                  <PackageCheck className="size-4.5" /> متوفر
                </span>
              )}
            </div>

            <div className="my-7 h-px bg-line" />

            <PurchasePanel
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                image_url: images[0] ?? null,
                final_price: p.final_price,
                stock: p.stock,
                sizes: p.sizes,
                colors: p.colors,
              }}
              currency={currency}
              whatsapp={settings.whatsapp}
              ordersEnabled={settings.orders_enabled}
              url={url.startsWith("http") ? url : `/products/${encodeURIComponent(p.slug)}`}
            />

            {(settings.delivery_fee > 0 || settings.free_delivery_over) && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl bg-mist p-4 text-sm">
                <Truck className="mt-0.5 size-5 shrink-0 text-accent" />
                <div>
                  <p className="font-bold">التوصيل</p>
                  <p className="mt-0.5 text-zinc-600">
                    {settings.delivery_fee > 0 ? `أجور التوصيل ${formatPrice(settings.delivery_fee, currency)}` : "التوصيل مجاني"}
                    {settings.free_delivery_over ? ` · مجاني للطلبات فوق ${formatPrice(settings.free_delivery_over, currency)}` : ""}
                  </p>
                </div>
              </div>
            )}

            {p.description && (
              <div className="mt-8">
                <h2 className="mb-3 text-lg font-extrabold">الوصف</h2>
                <Paragraphs text={p.description} className="text-[15px] leading-8 text-zinc-600" />
              </div>
            )}

            <dl className="mt-8 divide-y divide-line rounded-2xl border border-line text-sm">
              {p.category_name && <Row label="القسم" value={p.category_name} />}
              {p.brand_name && <Row label="العلامة التجارية" value={p.brand_name} />}
              {p.sku && <Row label="رمز المنتج" value={p.sku} ltr />}
              {p.sizes.length > 0 && <Row label="المقاسات المتوفرة" value={p.sizes.join("، ")} />}
              {p.colors.length > 0 && <Row label="الألوان" value={p.colors.map((c) => c.name).join("، ")} />}
            </dl>

            <p className="mt-6 flex items-center gap-2 text-xs text-zinc-500">
              <BadgeCheck className="size-4 text-accent" />
              يتم تأكيد الطلب معك هاتفياً قبل الشحن.
            </p>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <h2 className="mb-8 text-2xl font-black sm:text-3xl">منتجات مشابهة</h2>
          <ProductGrid items={similar} currency={currency} />
        </section>
      )}
    </>
  );
}

function Row({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-zinc-500">{label}</dt>
      <dd className={ltr ? "num font-bold" : "text-left font-bold"}>{value}</dd>
    </div>
  );
}
