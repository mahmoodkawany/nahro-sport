import { CustomersTable } from "@/components/admin/customers";
import { ListToolbar, Pager } from "@/components/admin/list-toolbar";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { searchTerm } from "@/lib/catalog";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Customer } from "@/lib/types";

export const metadata = { title: "العملاء" };
const PER = 25;

export default async function CustomersAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("customers");
  const sp = await searchParams;
  const sb = await createClient();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  let q = sb.from("customer_stats").select("*", { count: "exact" });
  const term = searchTerm(sp.q ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,phone.ilike.%${term}%,city.ilike.%${term}%`);
  const order = sp.sort === "spent" ? "total_spent" : sp.sort === "orders" ? "orders_count" : "created_at";
  const [{ data, count }, settings] = await Promise.all([
    q.order(order, { ascending: false }).range((page - 1) * PER, page * PER - 1),
    getSettings(),
  ]);
  return (
    <>
      <AdminTitle title="العملاء" description="يُضاف العملاء تلقائياً عند الطلب من الموقع (حسب رقم الهاتف)" />
      <ListToolbar
        placeholder="ابحث بالاسم أو الهاتف أو المدينة…"
        filters={[
          {
            name: "sort",
            label: "الأحدث",
            options: [
              { value: "spent", label: "الأعلى إنفاقاً" },
              { value: "orders", label: "الأكثر طلبات" },
            ],
          },
        ]}
      />
      <CustomersTable items={(data as Customer[]) ?? []} currency={settings.currency_label} filtered={Boolean(term)} />
      <Pager page={page} pages={Math.ceil((count ?? 0) / PER)} total={count ?? 0} />
    </>
  );
}
