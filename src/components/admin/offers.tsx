"use client";
import { BadgePercent, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { discountPercent, formatDate, formatPrice } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { CatalogProduct } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Lite = Pick<CatalogProduct, "id" | "name" | "price" | "sale_price" | "sale_ends_at" | "on_sale" | "final_price" | "image_url" | "category_id" | "category_name">;

/** rounds discounted prices to a clean value (nearest 250) */
const roundPrice = (v: number) => Math.max(0, Math.round(v / 250) * 250);

export function OffersManager({ products, categories, currency }: { products: Lite[]; categories: { id: string; name: string }[]; currency: string }) {
  const { run, busy } = useAction();
  const [scope, setScope] = useState<"pick" | "category" | "all">("pick");
  const [category, setCategory] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [percent, setPercent] = useState("10");
  const [ends, setEnds] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  useEffect(() => setPicked(new Set()), [products]);

  const pct = Math.min(Math.max(Number.parseInt(percent, 10) || 0, 0), 95);
  const targets = useMemo(() => {
    if (scope === "all") return products;
    if (scope === "category") return products.filter((p) => p.category_id === category);
    return products.filter((p) => picked.has(p.id));
  }, [scope, category, picked, products]);
  const visible = products.filter((p) => !q.trim() || p.name.includes(q.trim()));
  const withSale = products.filter((p) => p.sale_price != null);

  const apply = () =>
    run("apply", async () => {
      const sb = supabaseBrowser();
      const endsAt = ends ? new Date(ends).toISOString() : null;
      const rs = await Promise.all(
        targets
          .filter((p) => p.price > 0)
          .map((p) => {
            const sale = roundPrice(p.price * (1 - pct / 100));
            return sb.from("products").update({ sale_price: sale < p.price ? sale : null, sale_ends_at: endsAt }).eq("id", p.id);
          }),
      );
      return { error: rs.find((r) => r.error)?.error ?? null };
    }, { success: `تم تطبيق خصم ${pct}% على ${targets.length} منتج` });

  const clear = (ids: string[]) =>
    run(`clear-${ids.length === 1 ? ids[0] : "all"}`, async () => {
      const r = await supabaseBrowser().from("products").update({ sale_price: null, sale_ends_at: null }).in("id", ids);
      return r;
    }, { success: ids.length === 1 ? "تم إلغاء الخصم" : "تم إلغاء كل الخصومات" });

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="h-fit space-y-4 p-5 lg:col-span-2">
        <h2 className="font-extrabold">تطبيق خصم</h2>
        <Field label="على">
          <Select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
            <option value="pick">منتجات أختارها</option>
            <option value="category">كل منتجات قسم</option>
            <option value="all">كل المنتجات</option>
          </Select>
        </Field>
        {scope === "category" && (
          <Field label="القسم">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">اختر القسم</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {scope === "pick" && (
          <div>
            <div className="relative mb-2">
              <Search className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن منتج…" className="pr-9" />
            </div>
            <div className="scroll-thin max-h-64 space-y-0.5 overflow-y-auto rounded-xl border border-line p-1.5">
              {visible.length ? (
                visible.map((p) => (
                  <Checkbox
                    key={p.id}
                    className="rounded-lg px-2 py-1.5 hover:bg-mist"
                    checked={picked.has(p.id)}
                    onChange={(v) =>
                      setPicked((s) => {
                        const n = new Set(s);
                        if (v) n.add(p.id);
                        else n.delete(p.id);
                        return n;
                      })
                    }
                    label={
                      <span className="flex items-center gap-2">
                        <span className="truncate">{p.name}</span>
                        <span className="text-xs text-zinc-400">{formatPrice(p.price, currency)}</span>
                      </span>
                    }
                  />
                ))
              ) : (
                <p className="p-3 text-center text-sm text-zinc-500">لا توجد منتجات</p>
              )}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="نسبة الخصم %" htmlFor="of-pct">
            <Input id="of-pct" value={percent} onChange={(e) => setPercent(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" dir="ltr" className="num text-right" />
          </Field>
          <Field label="ينتهي في (اختياري)" htmlFor="of-end">
            <Input id="of-end" type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} dir="ltr" />
          </Field>
        </div>
        <p className="text-xs text-zinc-500">يُقرّب السعر بعد الخصم لأقرب 250 {currency}. يستبدل أي خصم سابق على المنتجات المختارة.</p>
        <Button className="w-full" onClick={apply} loading={busy === "apply"} disabled={!targets.length || pct <= 0}>
          <BadgePercent /> تطبيق على {targets.length} منتج
        </Button>
      </Card>

      <Card className="overflow-hidden lg:col-span-3">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-extrabold">المنتجات المخفّضة</h2>
          {withSale.length > 1 && (
            <Button variant="danger-ghost" size="sm" onClick={() => setConfirmClear(true)}>
              إلغاء كل الخصومات
            </Button>
          )}
        </div>
        {withSale.length ? (
          <ul className="divide-y divide-line">
            {withSale.map((p) => {
              const expired = p.sale_ends_at && Date.parse(p.sale_ends_at) <= Date.now();
              return (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="size-11 shrink-0 overflow-hidden rounded-xl bg-mist">
                    {p.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt="" className="size-full object-cover" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${p.id}`} className="block truncate text-sm font-bold hover:text-accent">
                      {p.name}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      <span className="line-through">{formatPrice(p.price, currency)}</span> ← <span className="font-bold text-ink">{formatPrice(p.sale_price!, currency)}</span>
                      {p.sale_ends_at && <> · {expired ? "انتهى" : "حتى"} {formatDate(p.sale_ends_at)}</>}
                    </p>
                  </div>
                  <Badge tone={expired ? "neutral" : "accent"}>-{discountPercent(p.price, p.sale_price)}%</Badge>
                  <button
                    onClick={() => clear([p.id])}
                    disabled={busy === `clear-${p.id}`}
                    className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-red-50 hover:text-red-600"
                    aria-label="إلغاء الخصم"
                    title="إلغاء الخصم"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<BadgePercent />} title="لا توجد خصومات حالياً" text="طبّق خصماً من النموذج، أو حدد «سعر الخصم» داخل صفحة المنتج." className="m-5" />
        )}
      </Card>
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="إلغاء كل الخصومات"
        text={`سيعود ${withSale.length} منتج إلى السعر الأصلي.`}
        confirmLabel="إلغاء الخصومات"
        loading={busy === "clear-all"}
        onConfirm={async () => {
          const ok = await clear(withSale.map((p) => p.id));
          if (ok) setConfirmClear(false);
        }}
      />
    </div>
  );
}
