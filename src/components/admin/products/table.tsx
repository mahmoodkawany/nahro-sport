"use client";
import { Copy, ExternalLink, Pencil, Plus, Shirt, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/field";
import { Badge, EmptyState } from "@/components/ui/misc";
import { formatPrice } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { CatalogProduct } from "@/lib/types";
import { removeProductImagesIfUnused } from "@/lib/upload";
import { useAction } from "@/lib/use-action";

export function ProductsTable({ items, currency, filtered }: { items: CatalogProduct[]; currency: string; filtered: boolean }) {
  const router = useRouter();
  const { run, busy } = useAction();
  const [del, setDel] = useState<CatalogProduct | null>(null);
  const sb = supabaseBrowser();

  const toggle = (p: CatalogProduct, field: "is_active" | "is_featured" | "is_bestseller", v: boolean) =>
    run(`${p.id}-${field}`, async () => sb.from("products").update({ [field]: v }).eq("id", p.id), {
      success: field === "is_active" ? (v ? "تم نشر المنتج" : "تم إخفاء المنتج") : "تم التحديث",
    });

  const duplicate = (p: CatalogProduct) =>
    run(`dup-${p.id}`, async () => {
      const { data: imgs } = await sb.from("product_images").select("url, path").eq("product_id", p.id).order("sort_order");
      const suffix = Math.random().toString(36).slice(2, 6);
      const { data, error } = await sb.rpc("save_product", {
        p: {
          name: `${p.name} (نسخة)`,
          slug: `${p.slug}-${suffix}`,
          description: p.description,
          category_id: p.category_id,
          brand_id: p.brand_id,
          price: p.price,
          sale_price: p.sale_price,
          sale_ends_at: p.sale_ends_at,
          stock: p.stock,
          sku: null,
          sizes: p.sizes,
          colors: p.colors,
          is_active: false,
          is_featured: false,
          is_bestseller: false,
          // the copy shows the same pictures; storage files are only deleted once no product uses them
          images: imgs ?? [],
        },
      });
      if (!error && data) router.push(`/admin/products/${data}`);
      return { error };
    }, { success: "تم نسخ المنتج (مخفي حتى تنشره)" });

  const remove = async () => {
    if (!del) return;
    const ok = await run(`del-${del.id}`, async () => {
      const { data: imgs } = await sb.from("product_images").select("url, path").eq("product_id", del.id);
      const res = await sb.from("products").delete().eq("id", del.id);
      if (!res.error) await removeProductImagesIfUnused(imgs ?? []);
      return res;
    }, { success: "تم حذف المنتج" });
    if (ok) setDel(null);
  };

  if (!items.length)
    return (
      <EmptyState
        icon={<Shirt />}
        title={filtered ? "لا توجد نتائج" : "لا توجد منتجات بعد"}
        text={filtered ? "جرّب تغيير البحث أو الفلاتر." : "ابدأ بإضافة أول منتج للمتجر."}
        action={
          !filtered && (
            <Button asChild>
              <Link href="/admin/products/new">
                <Plus /> إضافة منتج
              </Link>
            </Button>
          )
        }
        className="bg-white"
      />
    );

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-mist/70 text-right text-xs font-bold text-zinc-500">
              <tr>
                <th className="px-4 py-3">المنتج</th>
                <th className="px-3 py-3">السعر</th>
                <th className="px-3 py-3">الكمية</th>
                <th className="px-3 py-3">منشور</th>
                <th className="px-3 py-3">مميز</th>
                <th className="px-3 py-3">الأكثر مبيعاً</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-mist/40">
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                        {p.image_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image_url} alt="" className="size-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-1 font-bold hover:text-accent">{p.name}</span>
                        <span className="block text-xs text-zinc-500">
                          {p.category_name ?? "بدون قسم"}
                          {p.sku ? <span className="num"> · {p.sku}</span> : null}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <span className="block font-bold">{formatPrice(p.final_price, currency)}</span>
                    {p.on_sale && <span className="block text-xs text-zinc-400 line-through">{formatPrice(p.price, currency)}</span>}
                  </td>
                  <td className="px-3 py-3">
                    {p.stock <= 0 ? <Badge tone="red">نفد</Badge> : p.stock <= 3 ? <Badge tone="amber">{p.stock}</Badge> : <span className="num font-bold">{p.stock}</span>}
                  </td>
                  <td className="px-3 py-3">
                    <Switch checked={p.is_active} onChange={(v) => toggle(p, "is_active", v)} disabled={busy === `${p.id}-is_active`} />
                  </td>
                  <td className="px-3 py-3">
                    <Switch checked={p.is_featured} onChange={(v) => toggle(p, "is_featured", v)} disabled={busy === `${p.id}-is_featured`} />
                  </td>
                  <td className="px-3 py-3">
                    <Switch checked={p.is_bestseller} onChange={(v) => toggle(p, "is_bestseller", v)} disabled={busy === `${p.id}-is_bestseller`} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {p.is_active && (
                        <Button asChild variant="ghost" size="icon-sm" title="عرض في الموقع">
                          <Link href={`/products/${encodeURIComponent(p.slug)}`} target="_blank" aria-label="عرض في الموقع">
                            <ExternalLink />
                          </Link>
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-sm" onClick={() => duplicate(p)} loading={busy === `dup-${p.id}`} title="نسخ" aria-label="نسخ المنتج">
                        {busy !== `dup-${p.id}` && <Copy />}
                      </Button>
                      <Button asChild variant="ghost" size="icon-sm" title="تعديل">
                        <Link href={`/admin/products/${p.id}`} aria-label="تعديل">
                          <Pencil />
                        </Link>
                      </Button>
                      <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(p)} title="حذف" aria-label="حذف">
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف المنتج"
        text={
          <>
            سيتم حذف «{del?.name}» وصوره نهائياً. الطلبات السابقة تحتفظ باسم المنتج وسعره.
          </>
        }
        onConfirm={remove}
        loading={busy === `del-${del?.id}`}
      />
    </>
  );
}
