"use client";
import { Phone, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Badge, EmptyState, Spinner } from "@/components/ui/misc";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { statusInfo } from "@/lib/orders";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Customer, Order } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { telLink, whatsappLink } from "@/lib/whatsapp";

export function CustomersTable({ items, currency, filtered }: { items: Customer[]; currency: string; filtered: boolean }) {
  const [open, setOpen] = useState<Customer | null>(null);
  if (!items.length)
    return <EmptyState icon={<Users />} title={filtered ? "لا توجد نتائج" : "لا يوجد عملاء بعد"} text="يظهر العملاء هنا بعد أول طلب من الموقع." className="bg-white" />;
  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-mist/70 text-right text-xs font-bold text-zinc-500">
              <tr>
                <th className="px-4 py-3">العميل</th>
                <th className="px-3 py-3">المدينة</th>
                <th className="px-3 py-3">الطلبات</th>
                <th className="px-3 py-3">إجمالي المشتريات</th>
                <th className="px-3 py-3">آخر طلب</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-mist/40">
                  <td className="px-4 py-3">
                    <button onClick={() => setOpen(c)} className="text-right">
                      <span className="block font-bold hover:text-accent">{c.name}</span>
                      <span className="num block text-xs text-zinc-500">{c.phone}</span>
                    </button>
                  </td>
                  <td className="px-3 py-3">{c.city ?? "—"}</td>
                  <td className="num px-3 py-3 font-bold">{c.orders_count ?? 0}</td>
                  <td className="px-3 py-3 font-bold">{formatPrice(c.total_spent ?? 0, currency)}</td>
                  <td className="px-3 py-3 text-xs text-zinc-500">{c.last_order_at ? formatDate(c.last_order_at) : "—"}</td>
                  <td className="px-4 py-3 text-left">
                    <Button variant="outline" size="sm" onClick={() => setOpen(c)}>
                      التفاصيل
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {open && <CustomerDialog customer={open} currency={currency} onClose={() => setOpen(null)} />}
    </>
  );
}

function CustomerDialog({ customer: c, currency, onClose }: { customer: Customer; currency: string; onClose: () => void }) {
  const { run, busy } = useAction();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [form, setForm] = useState({ name: c.name, city: c.city ?? "", address: c.address ?? "", email: c.email ?? "", notes: c.notes ?? "" });
  useEffect(() => {
    supabaseBrowser()
      .from("orders")
      .select("*")
      .eq("customer_id", c.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => setOrders((data as Order[]) ?? []));
  }, [c.id]);
  const wa = whatsappLink(c.phone);
  const tel = telLink(c.phone);
  const save = async () => {
    const ok = await run(
      "save",
      async () =>
        supabaseBrowser()
          .from("customers")
          .update({ name: form.name.trim() || c.name, city: form.city.trim() || null, address: form.address.trim() || null, email: form.email.trim() || null, notes: form.notes.trim() || null })
          .eq("id", c.id),
      { success: "تم حفظ بيانات العميل" },
    );
    if (ok) onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={c.name}
      description={<span className="num">{c.phone}</span>}
      className="max-w-2xl"
      footer={
        <>
          {wa && (
            <Button asChild variant="whatsapp" size="sm">
              <a href={wa} target="_blank" rel="noopener noreferrer">
                واتساب
              </a>
            </Button>
          )}
          {tel && (
            <Button asChild variant="outline" size="sm">
              <a href={tel}>
                <Phone /> اتصال
              </a>
            </Button>
          )}
          <Button size="sm" onClick={save} loading={busy === "save"}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="الاسم" htmlFor="cu-name">
          <Input id="cu-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="البريد الإلكتروني" htmlFor="cu-email">
          <Input id="cu-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} dir="ltr" className="text-right" />
        </Field>
        <Field label="المدينة" htmlFor="cu-city">
          <Input id="cu-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </Field>
        <Field label="العنوان" htmlFor="cu-addr">
          <Input id="cu-addr" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="ملاحظات داخلية" htmlFor="cu-notes" className="sm:col-span-2">
          <Textarea id="cu-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="min-h-0" />
        </Field>
      </div>
      <h3 className="mt-6 mb-2 text-sm font-extrabold">الطلبات</h3>
      {orders === null ? (
        <Spinner className="py-6" />
      ) : orders.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {orders.map((o) => {
            const st = statusInfo(o.status);
            return (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-mist/60">
                  <span className="num font-extrabold">#{o.number}</span>
                  <span className="flex-1 text-xs text-zinc-500">{formatDateTime(o.created_at)}</span>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <span className="font-bold">{formatPrice(o.total, currency)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">لا توجد طلبات.</p>
      )}
    </Dialog>
  );
}
