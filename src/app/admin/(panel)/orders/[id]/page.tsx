import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/admin/order-detail";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem } from "@/lib/types";

export const metadata = { title: "تفاصيل الطلب" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("orders");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await createClient();
  const [{ data: order }, { data: items }, settings] = await Promise.all([
    sb.from("orders").select("*").eq("id", id).maybeSingle(),
    sb.from("order_items").select("*").eq("order_id", id),
    getSettings(),
  ]);
  if (!order) notFound();
  const o = order as Order;
  const { count } = o.customer_id
    ? await sb.from("orders").select("id", { count: "exact", head: true }).eq("customer_id", o.customer_id)
    : { count: 1 };
  return <OrderDetail key={o.updated_at} order={o} items={(items as OrderItem[]) ?? []} currency={settings.currency_label} storeName={settings.store_name} customerOrders={count ?? 1} />;
}
