import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { ListToolbar, Pager } from "@/components/admin/list-toolbar";
import { AdminTitle } from "@/components/admin/title";
import { Badge, EmptyState } from "@/components/ui/misc";
import { requireStaff } from "@/lib/auth";
import { searchTerm } from "@/lib/catalog";
import { getSettings } from "@/lib/data";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, statusInfo } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

export const metadata = { title: "الطلبات" };
const PER = 25;

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("orders");
  const sp = await searchParams;
  const sb = await createClient();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  let q = sb.from("orders").select("*, order_items(quantity)", { count: "exact" });
  if (sp.status && ORDER_STATUSES.some((s) => s.id === sp.status)) q = q.eq("status", sp.status);
  const term = searchTerm(sp.q ?? "").replace(/^#/, "");
  if (term) {
    const n = Number.parseInt(term, 10);
    q = /^\d{1,9}$/.test(term) && n < 1_000_000_000
      ? q.or(`number.eq.${n},phone.ilike.%${term}%`)
      : q.or(`customer_name.ilike.%${term}%,phone.ilike.%${term}%,city.ilike.%${term}%`);
  }
  const [{ data, count }, counts, settings] = await Promise.all([
    q.order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1),
    Promise.all(ORDER_STATUSES.map((s) => sb.from("orders").select("id", { count: "exact", head: true }).eq("status", s.id))),
    getSettings(),
  ]);
  const orders = (data ?? []) as (Order & { order_items: { quantity: number }[] })[];
  const all = counts.reduce((n, c) => n + (c.count ?? 0), 0);
  return (
    <>
      <AdminTitle title="الطلبات" description="تابع الطلبات وغيّر حالتها" />
      <ListToolbar
        placeholder="ابحث برقم الطلب أو الاسم أو الهاتف…"
        tabs={{
          name: "status",
          options: [{ value: "", label: "الكل", count: all }, ...ORDER_STATUSES.map((s, i) => ({ value: s.id, label: s.label, count: counts[i].count ?? 0 }))],
        }}
      />
      {orders.length ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-mist/70 text-right text-xs font-bold text-zinc-500">
                <tr>
                  <th className="px-4 py-3">الطلب</th>
                  <th className="px-3 py-3">العميل</th>
                  <th className="px-3 py-3">المدينة</th>
                  <th className="px-3 py-3">القطع</th>
                  <th className="px-3 py-3">الإجمالي</th>
                  <th className="px-3 py-3">الحالة</th>
                  <th className="px-4 py-3">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => {
                  const st = statusInfo(o.status);
                  return (
                    <tr key={o.id} className="relative hover:bg-mist/40">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="num font-extrabold after:absolute after:inset-0 hover:text-accent">
                          #{o.number}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-bold">{o.customer_name}</span>
                        <span className="num block text-xs text-zinc-500">{o.phone}</span>
                      </td>
                      <td className="px-3 py-3">{o.city}</td>
                      <td className="num px-3 py-3">{o.order_items.reduce((n, i) => n + i.quantity, 0)}</td>
                      <td className="px-3 py-3 font-bold">{formatPrice(o.total, settings.currency_label)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{formatDateTime(o.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState icon={<ShoppingCart />} title={sp.q || sp.status ? "لا توجد طلبات مطابقة" : "لا توجد طلبات بعد"} text="تظهر هنا الطلبات القادمة من صفحة السلة في الموقع." className="bg-white" />
      )}
      <Pager page={page} pages={Math.ceil((count ?? 0) / PER)} total={count ?? 0} />
    </>
  );
}
