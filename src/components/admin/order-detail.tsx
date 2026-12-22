"use client";
import { ArrowRight, MapPin, Phone, Printer, Save, StickyNote, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { Badge, Card } from "@/components/ui/misc";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, statusInfo } from "@/lib/orders";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { telLink, whatsappLink } from "@/lib/whatsapp";

export function OrderDetail({
  order: o,
  items,
  currency,
  storeName,
  customerOrders,
}: {
  order: Order;
  items: OrderItem[];
  currency: string;
  storeName: string;
  customerOrders: number;
}) {
  const { run, busy } = useAction();
  const [notes, setNotes] = useState(o.admin_notes ?? "");
  const st = statusInfo(o.status);
  const sb = supabaseBrowser();

  const setStatus = (s: OrderStatus) =>
    run(`s-${s}`, async () => sb.from("orders").update({ status: s }).eq("id", o.id), {
      success: `تم تغيير الحالة إلى «${statusInfo(s).label}»${s === "cancelled" ? " وأُعيدت الكميات للمخزون" : ""}`,
    });

  const wa = whatsappLink(
    o.phone,
    `مرحباً ${o.customer_name}، معك ${storeName} بخصوص طلبك رقم #${o.number} بقيمة ${formatPrice(o.total, currency)}.`,
  );
  const tel = telLink(o.phone);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/admin/orders" className="grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-mist" aria-label="العودة للطلبات">
            <ArrowRight className="size-5" />
          </Link>
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-black">
              طلب <span className="num">#{o.number}</span>
              <Badge tone={st.tone} className="text-sm">
                {st.label}
              </Badge>
            </h1>
            <p className="text-sm text-zinc-500">{formatDateTime(o.created_at)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {wa && (
            <Button asChild variant="whatsapp">
              <a href={wa} target="_blank" rel="noopener noreferrer">
                واتساب
              </a>
            </Button>
          )}
          {tel && (
            <Button asChild variant="outline">
              <a href={tel}>
                <Phone /> اتصال
              </a>
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> طباعة
          </Button>
        </div>
      </div>

      <Card className="mb-5 p-4 print:hidden">
        <p className="mb-3 text-sm font-extrabold">حالة الطلب</p>
        <div className="flex flex-wrap gap-2">
          {ORDER_STATUSES.map((s) => (
            <button
              key={s.id}
              onClick={() => s.id !== o.status && setStatus(s.id)}
              disabled={!!busy}
              className={cn(
                "h-10 rounded-xl px-4 text-sm font-bold transition disabled:opacity-60",
                s.id === o.status ? "bg-ink text-white" : "border border-line bg-white hover:border-ink",
                s.id === "cancelled" && s.id !== o.status && "text-red-600 hover:border-red-600",
              )}
              aria-pressed={s.id === o.status}
            >
              {busy === `s-${s.id}` ? "…" : s.label}
            </button>
          ))}
        </div>
        {o.status === "cancelled" && <p className="mt-3 text-xs text-zinc-500">الكميات أُعيدت للمخزون. إعادة فتح الطلب تخصمها مجدداً.</p>}
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-extrabold">المنتجات</h2>
          </div>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 px-5 py-4">
                <span className="size-16 shrink-0 overflow-hidden rounded-xl bg-mist">
                  {i.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image_url} alt="" className="size-full object-cover" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  {i.product_id ? (
                    <Link href={`/admin/products/${i.product_id}`} className="font-bold hover:text-accent">
                      {i.product_name}
                    </Link>
                  ) : (
                    <p className="font-bold">{i.product_name}</p>
                  )}
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {[i.size && `المقاس: ${i.size}`, i.color && `اللون: ${i.color}`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {formatPrice(i.unit_price, currency)} × <span className="num">{i.quantity}</span>
                  </p>
                </div>
                <span className="font-extrabold">{formatPrice(i.line_total, currency)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-line bg-mist/40 px-5 py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">المجموع الفرعي</span>
              <span className="font-bold">{formatPrice(o.subtotal, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">التوصيل</span>
              <span className="font-bold">{o.delivery_fee ? formatPrice(o.delivery_fee, currency) : "مجاني"}</span>
            </div>
            <div className="flex justify-between text-base font-black">
              <span>الإجمالي</span>
              <span>{formatPrice(o.total, currency)}</span>
            </div>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="space-y-3 p-5 text-sm">
            <h2 className="font-extrabold">العميل</h2>
            <p className="flex items-center gap-2">
              <User className="size-4 text-zinc-400" />
              <span className="font-bold">{o.customer_name}</span>
              {customerOrders > 1 && <Badge tone="green">عميل متكرر · {customerOrders} طلبات</Badge>}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="size-4 text-zinc-400" />
              <span className="num">{o.phone}</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-zinc-400" />
              <span>
                {o.city} — {o.address}
              </span>
            </p>
            {o.notes && (
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
                <StickyNote className="mt-0.5 size-4 shrink-0" />
                {o.notes}
              </p>
            )}
            {o.customer_id && (
              <Link href={`/admin/customers?q=${encodeURIComponent(o.phone)}`} className="inline-block text-xs font-bold text-accent hover:underline print:hidden">
                عرض ملف العميل
              </Link>
            )}
          </Card>

          <Card className="p-5 print:hidden">
            <Field label="ملاحظات داخلية" hint="لا يراها العميل" htmlFor="o-admin-notes">
              <Textarea id="o-admin-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </Field>
            <Button
              variant="outline"
              className="mt-3"
              loading={busy === "notes"}
              disabled={notes === (o.admin_notes ?? "")}
              onClick={() => run("notes", async () => sb.from("orders").update({ admin_notes: notes.trim() || null }).eq("id", o.id), { success: "تم حفظ الملاحظات" })}
            >
              {busy !== "notes" && <Save />} حفظ الملاحظات
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
