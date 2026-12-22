import { AlertTriangle, ArrowLeft, Boxes, Mail, ShoppingCart, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { SalesChart } from "@/components/admin/sales-chart";
import { AdminTitle } from "@/components/admin/title";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/format";
import { statusInfo } from "@/lib/orders";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

export const metadata = { title: "لوحة المعلومات" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const [session, settings, sp] = await Promise.all([requireStaff(), getSettings(), searchParams]);
  const sb = await createClient();
  const P = session.permissions;
  const seeOrders = can(P, "orders");
  const seeProducts = can(P, "products");
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [month, today, newOrders, recent, chart, products, outOfStock, lowStock, customers, unread] = await Promise.all([
    seeOrders ? sb.from("orders").select("total, status").gte("created_at", monthStart.toISOString()).limit(10000) : null,
    seeOrders ? sb.from("orders").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()) : null,
    seeOrders ? sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    seeOrders ? sb.from("orders").select("*").order("created_at", { ascending: false }).limit(6) : null,
    seeOrders ? sb.rpc("sales_by_day", { p_days: 30 }) : null,
    seeProducts ? sb.from("products").select("id", { count: "exact", head: true }).eq("is_active", true) : null,
    seeProducts ? sb.from("products").select("id", { count: "exact", head: true }).eq("is_active", true).lte("stock", 0) : null,
    seeProducts ? sb.from("products").select("id, name, stock").eq("is_active", true).lte("stock", 3).order("stock").limit(6) : null,
    can(P, "customers") || seeOrders ? sb.from("customers").select("id", { count: "exact", head: true }) : null,
    can(P, "messages") ? sb.from("messages").select("id", { count: "exact", head: true }).eq("is_read", false).eq("is_archived", false) : null,
  ]);

  const monthRows = (month?.data ?? []) as { total: number; status: string }[];
  const revenue = monthRows.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);
  const currency = settings.currency_label;

  const stats = [
    seeOrders && { label: "مبيعات هذا الشهر", value: formatPrice(revenue, currency), sub: `${formatNumber(monthRows.filter((o) => o.status !== "cancelled").length)} طلب`, icon: TrendingUp, href: "/admin/orders" },
    seeOrders && { label: "طلبات اليوم", value: formatNumber(today?.count ?? 0), sub: `${formatNumber(newOrders?.count ?? 0)} بانتظار المعالجة`, icon: ShoppingCart, href: "/admin/orders?status=new" },
    seeProducts && { label: "المنتجات النشطة", value: formatNumber(products?.count ?? 0), sub: `${formatNumber(outOfStock?.count ?? 0)} نفدت كميتها`, icon: Boxes, href: "/admin/products" },
    customers && { label: "العملاء", value: formatNumber(customers.count ?? 0), sub: "من الطلبات", icon: Users, href: "/admin/customers" },
    unread && { label: "رسائل غير مقروءة", value: formatNumber(unread.count ?? 0), sub: "من نموذج التواصل", icon: Mail, href: "/admin/messages" },
  ].filter(Boolean) as { label: string; value: string; sub: string; icon: React.ElementType; href: string }[];

  const chartData = ((chart?.data ?? []) as { day: string; orders: number; revenue: number }[]).map((d) => ({
    day: d.day,
    orders: Number(d.orders),
    revenue: Number(d.revenue),
  }));
  const recentOrders = (recent?.data ?? []) as Order[];
  const low = (lowStock?.data ?? []) as { id: string; name: string; stock: number }[];

  return (
    <>
      <AdminTitle title="لوحة المعلومات" description="نظرة سريعة على أداء المتجر" />
      {sp.denied && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <AlertTriangle className="size-4" /> ليست لديك صلاحية لفتح تلك الصفحة.
        </div>
      )}

      {stats.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.slice(0, 4).map((s) => (
            <Link key={s.label} href={s.href} className="group rounded-2xl border border-line bg-white p-5 transition hover:border-zinc-300 hover:shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-zinc-500">{s.label}</p>
                <span className="grid size-10 place-items-center rounded-xl bg-mist text-ink transition group-hover:bg-accent group-hover:text-white">
                  <s.icon className="size-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-black">{s.value}</p>
              <p className="mt-1 text-xs text-zinc-500">{s.sub}</p>
            </Link>
          ))}
        </div>
      )}

      {seeOrders && (
        <Card className="mt-5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-extrabold">المبيعات خلال آخر 30 يوماً</h2>
            <span className="text-xs text-zinc-500">بدون الطلبات الملغاة</span>
          </div>
          {chartData.some((d) => d.orders > 0) ? (
            <SalesChart data={chartData} currency={currency} />
          ) : (
            <EmptyState title="لا توجد مبيعات بعد" text="سيظهر الرسم البياني بعد وصول أول طلب." className="border-0 py-10" />
          )}
        </Card>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {seeOrders && (
          <Card className="overflow-hidden xl:col-span-2">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-extrabold">أحدث الطلبات</h2>
              <Link href="/admin/orders" className="flex items-center gap-1 text-sm font-bold text-accent">
                كل الطلبات <ArrowLeft className="size-4" />
              </Link>
            </div>
            {recentOrders.length ? (
              <ul className="divide-y divide-line">
                {recentOrders.map((o) => {
                  const st = statusInfo(o.status);
                  return (
                    <li key={o.id}>
                      <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-mist/60">
                        <span className="num w-16 font-extrabold">#{o.number}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{o.customer_name}</span>
                          <span className="block text-xs text-zinc-500">{formatDateTime(o.created_at)}</span>
                        </span>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <span className="hidden w-28 text-left text-sm font-bold sm:block">{formatPrice(o.total, currency)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState title="لا توجد طلبات بعد" className="m-5" />
            )}
          </Card>
        )}
        {seeProducts && (
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-extrabold">كميات منخفضة</h2>
            </div>
            {low.length ? (
              <ul className="divide-y divide-line">
                {low.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-mist/60">
                      <span className="truncate text-sm font-bold">{p.name}</span>
                      <Badge tone={p.stock <= 0 ? "red" : "amber"}>{p.stock <= 0 ? "نفد" : `${p.stock} متبقٍ`}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-zinc-500">كل المنتجات بكميات جيدة.</p>
            )}
          </Card>
        )}
      </div>

      {!stats.length && <EmptyState title="مرحباً بك" text="استخدم القائمة الجانبية للوصول إلى الأقسام المتاحة لك." />}
    </>
  );
}
