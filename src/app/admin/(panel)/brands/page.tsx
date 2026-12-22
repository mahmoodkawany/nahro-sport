import { TaxonomyManager } from "@/components/admin/categories";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Brand } from "@/lib/types";

export const metadata = { title: "العلامات التجارية" };

export default async function BrandsAdmin() {
  await requireStaff("brands");
  const sb = await createClient();
  const [{ data }, { data: products }] = await Promise.all([
    sb.from("brands").select("*").order("sort_order").order("name"),
    sb.from("products").select("brand_id").not("brand_id", "is", null).limit(10000),
  ]);
  const counts = new Map<string, number>();
  for (const p of products ?? []) counts.set(p.brand_id as string, (counts.get(p.brand_id as string) ?? 0) + 1);
  const items = ((data as Brand[]) ?? []).map((b) => ({ ...b, product_count: counts.get(b.id) ?? 0 }));
  return (
    <>
      <AdminTitle title="العلامات التجارية" description="تظهر في فلتر المنتجات وصفحة المنتج" />
      <TaxonomyManager kind="brands" items={items} />
    </>
  );
}
