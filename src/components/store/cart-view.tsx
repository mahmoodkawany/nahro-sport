"use client";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { cart, cartTotal, useCart } from "@/lib/cart";
import { arabicError } from "@/lib/errors";
import { formatPrice } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

type Placed = { number: number; subtotal: number; delivery_fee: number; total: number; items: { product_name: string; quantity: number; size: string | null; color: string | null; line_total: number }[] };

export function CartView({
  currency,
  deliveryFee,
  freeOver,
  whatsapp,
  ordersEnabled,
  storeName,
}: {
  currency: string;
  deliveryFee: number;
  freeOver: number | null;
  whatsapp: string | null;
  ordersEnabled: boolean;
  storeName: string;
}) {
  const lines = useCart();
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(true);
  const [form, setForm] = useState({ name: "", phone: "", city: "", address: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState<{ order: Placed; customer: typeof form } | null>(null);

  useEffect(() => setHydrated(true), []);

  // refresh prices, stock and availability from the shop
  useEffect(() => {
    if (!hydrated) return;
    const ids = [...new Set(lines.map((l) => l.product_id))];
    if (!ids.length) {
      setSyncing(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabaseBrowser()
        .from("catalog_products")
        .select("id, name, slug, final_price, stock, is_active, image_url")
        .in("id", ids);
      if (cancelled) return;
      setSyncing(false);
      if (error || !data) return;
      const byId = new Map(data.map((d) => [d.id as string, d]));
      let changed = false;
      cart.sync((l) => {
        const d = byId.get(l.product_id);
        if (!d || !d.is_active) {
          changed = true;
          return null;
        }
        const next = { ...l, name: d.name, slug: d.slug, price: d.final_price, stock: d.stock, image_url: d.image_url ?? l.image_url };
        if (d.stock > 0 && next.quantity > d.stock) next.quantity = d.stock;
        if (next.price !== l.price || next.quantity !== l.quantity) changed = true;
        return next;
      });
      if (changed) toast.info("تم تحديث السلة حسب الأسعار والكميات الحالية");
    })();
    return () => {
      cancelled = true;
    };
    // run once after the cart is read from the device
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const available = lines.filter((l) => l.stock > 0);
  const subtotal = cartTotal(available);
  const fee = freeOver != null && subtotal >= freeOver ? 0 : deliveryFee;
  const total = subtotal + (available.length ? fee : 0);
  const toFree = freeOver != null && freeOver > subtotal ? freeOver - subtotal : 0;
  const hasOut = lines.some((l) => l.stock <= 0);

  const waCartText = useMemo(() => {
    const items = available.map((l) => `• ${l.name}${l.size ? ` / ${l.size}` : ""}${l.color ? ` / ${l.color}` : ""} × ${l.quantity}`);
    return [`مرحباً ${storeName}، أريد طلب:`, ...items, `المجموع: ${formatPrice(total, currency)}`].join("\n");
  }, [available, storeName, total, currency]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "اكتب الاسم الكامل.";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) er.phone = "اكتب رقم هاتف صحيح.";
    if (form.city.trim().length < 2) er.city = "اكتب المدينة.";
    if (form.address.trim().length < 3) er.address = "اكتب العنوان بالتفصيل.";
    setErrors(er);
    if (Object.keys(er).length) return;
    if (!available.length) return;
    setPlacing(true);
    const { data, error } = await supabaseBrowser().rpc("place_order", {
      p: { ...form, items: available.map((l) => ({ product_id: l.product_id, quantity: l.quantity, size: l.size, color: l.color })) },
    });
    setPlacing(false);
    if (error) {
      toast.error(arabicError(error, "تعذّر إرسال الطلب. حاول مجدداً."));
      return;
    }
    setPlaced({ order: data as Placed, customer: form });
    cart.clear();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (placed) {
    const o = placed.order;
    const waText = [
      `مرحباً ${storeName}، أرسلت طلباً من الموقع.`,
      `رقم الطلب: #${o.number}`,
      ...o.items.map((i) => `• ${i.product_name}${i.size ? ` / ${i.size}` : ""}${i.color ? ` / ${i.color}` : ""} × ${i.quantity}`),
      `المجموع: ${formatPrice(o.total, currency)}`,
      `الاسم: ${placed.customer.name}`,
    ].join("\n");
    const wa = whatsappLink(whatsapp, waText);
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:py-24">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}>
          <CheckCircle2 className="mx-auto size-20 text-emerald-500" />
        </motion.div>
        <h1 className="mt-6 text-3xl font-black">تم استلام طلبك</h1>
        <p className="mt-3 text-zinc-600">
          رقم طلبك <span className="num font-extrabold text-ink">#{o.number}</span>. سنتصل بك على الرقم <span className="num font-bold">{placed.customer.phone}</span> لتأكيد الطلب والتوصيل.
        </p>
        <div className="mt-8 rounded-3xl border border-line p-5 text-right">
          {o.items.map((i, k) => (
            <div key={k} className="flex justify-between gap-4 py-1.5 text-sm">
              <span>
                {i.product_name}
                {i.size ? ` · ${i.size}` : ""}
                {i.color ? ` · ${i.color}` : ""} <span className="num text-zinc-500">× {i.quantity}</span>
              </span>
              <span className="shrink-0 font-bold">{formatPrice(i.line_total, currency)}</span>
            </div>
          ))}
          <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">التوصيل</span>
              <span>{o.delivery_fee ? formatPrice(o.delivery_fee, currency) : "مجاني"}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold">
              <span>الإجمالي</span>
              <span>{formatPrice(o.total, currency)}</span>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1fae54] px-6 font-bold text-white hover:bg-[#1a9a4a]">
              أرسل التفاصيل عبر واتساب
            </a>
          )}
          <Button asChild variant="outline" size="lg">
            <Link href="/products">متابعة التسوق</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!hydrated)
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-mist" />
        <div className="mt-8 h-40 animate-pulse rounded-3xl bg-mist" />
      </div>
    );

  if (!lines.length)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <span className="grid size-20 place-items-center rounded-3xl bg-mist text-zinc-400">
          <ShoppingBag className="size-10" />
        </span>
        <h1 className="mt-6 text-2xl font-black">سلتك فارغة</h1>
        <p className="mt-2 text-zinc-500">أضف منتجاتك المفضلة وستظهر هنا.</p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/products">
            تصفح المنتجات <ArrowLeft />
          </Link>
        </Button>
      </div>
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-black sm:text-4xl">سلة المشتريات</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div>
          {freeOver != null && freeOver > 0 && (
            <div className="mb-5 rounded-2xl bg-mist p-4">
              <p className="flex items-center gap-2 text-sm font-bold">
                <Truck className="size-4.5 text-accent" />
                {toFree > 0 ? <>أضف {formatPrice(toFree, currency)} للحصول على توصيل مجاني</> : "طلبك مؤهل للتوصيل المجاني"}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-200">
                <div className="bg-sweep h-full rounded-full transition-all" style={{ width: `${Math.min(100, (subtotal / freeOver) * 100)}%` }} />
              </div>
            </div>
          )}
          <ul className={cn("divide-y divide-line rounded-3xl border border-line", syncing && "opacity-70")}>
            {lines.map((l) => {
              const out = l.stock <= 0;
              return (
                <li key={l.key} className="flex gap-4 p-4">
                  <Link href={`/products/${encodeURIComponent(l.slug)}`} className="size-24 shrink-0 overflow-hidden rounded-2xl bg-mist sm:size-28">
                    {l.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.image_url} alt={l.name} className={cn("size-full object-cover", out && "opacity-50 grayscale")} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/products/${encodeURIComponent(l.slug)}`} className="line-clamp-2 font-bold hover:text-accent">
                          {l.name}
                        </Link>
                        <p className="mt-1 text-xs text-zinc-500">
                          {[l.size && `المقاس: ${l.size}`, l.color && `اللون: ${l.color}`].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          cart.remove(l.key);
                          toast.success("تمت إزالة المنتج من السلة");
                        }}
                        className="grid size-9 shrink-0 place-items-center rounded-xl text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`إزالة ${l.name}`}
                      >
                        <Trash2 className="size-4.5" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                      {out ? (
                        <span className="text-sm font-bold text-red-600">نفدت الكمية — لن يُضاف للطلب</span>
                      ) : (
                        <div className="flex h-10 items-center rounded-xl border border-line">
                          <button onClick={() => cart.setQuantity(l.key, l.quantity - 1)} disabled={l.quantity <= 1} className="grid size-10 place-items-center disabled:opacity-30" aria-label="إنقاص">
                            <Minus className="size-4" />
                          </button>
                          <span className="num w-8 text-center text-sm font-extrabold">{l.quantity}</span>
                          <button onClick={() => cart.setQuantity(l.key, l.quantity + 1)} disabled={l.quantity >= l.stock} className="grid size-10 place-items-center disabled:opacity-30" aria-label="زيادة">
                            <Plus className="size-4" />
                          </button>
                        </div>
                      )}
                      <span className="font-extrabold">{formatPrice(l.price * l.quantity, currency)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {hasOut && <p className="mt-3 text-sm text-red-600">بعض المنتجات نفدت. احذفها أو أكمل الطلب بالمنتجات المتوفرة.</p>}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">ملخص الطلب</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">المجموع الفرعي</span>
                <span className="font-bold">{formatPrice(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">التوصيل</span>
                <span className="font-bold">{fee > 0 ? formatPrice(fee, currency) : "مجاني"}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-black">
                <span>الإجمالي</span>
                <span>{formatPrice(total, currency)}</span>
              </div>
            </div>

            {ordersEnabled ? (
              <form onSubmit={place} className="mt-6 space-y-3.5" noValidate>
                <h3 className="text-sm font-extrabold">معلومات التوصيل</h3>
                <Field label="الاسم الكامل" error={errors.name} htmlFor="o-name">
                  <Input id="o-name" value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
                </Field>
                <Field label="رقم الهاتف" error={errors.phone} htmlFor="o-phone">
                  <Input id="o-phone" value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" placeholder="07XX XXX XXXX" aria-invalid={!!errors.phone} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="المدينة" error={errors.city} htmlFor="o-city">
                    <Input id="o-city" value={form.city} onChange={set("city")} autoComplete="address-level2" aria-invalid={!!errors.city} />
                  </Field>
                  <Field label="المنطقة / العنوان" error={errors.address} htmlFor="o-address">
                    <Input id="o-address" value={form.address} onChange={set("address")} autoComplete="street-address" aria-invalid={!!errors.address} />
                  </Field>
                </div>
                <Field label="ملاحظات (اختياري)" htmlFor="o-notes">
                  <Textarea id="o-notes" value={form.notes} onChange={set("notes")} rows={2} className="min-h-0" />
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={placing} disabled={!available.length || syncing}>
                  تأكيد الطلب · {formatPrice(total, currency)}
                </Button>
                <p className="text-center text-xs text-zinc-500">الدفع عند الاستلام. سنتصل بك لتأكيد الطلب.</p>
              </form>
            ) : (
              <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">استقبال الطلبات من الموقع متوقف مؤقتاً. يمكنك الطلب عبر واتساب.</p>
            )}

            {whatsappLink(whatsapp) && available.length > 0 && (
              <a
                href={whatsappLink(whatsapp, waCartText)!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl border border-[#1fae54] font-bold text-[#178a42] hover:bg-[#1fae54]/5"
              >
                أو اطلب عبر واتساب
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
