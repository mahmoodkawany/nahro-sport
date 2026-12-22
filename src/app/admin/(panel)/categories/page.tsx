import { TaxonomyManager } from "@/components/admin/categories";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export const metadata = { title: "الأقسام" };

export default async function CategoriesAdmin() {
  await requireStaff("categories");
  const sb = await createClient();
  const [{ data }, { data: products }] = await Promise.all([
    sb.from("categories").select("*").order("sort_order").order("name"),
    sb.from("products").select("category_id").not("category_id", "is", null).limit(10000),
  ]);
  const counts = new Map<string, number>();
  for (const p of products ?? []) counts.set(p.category_id as string, (counts.get(p.category_id as string) ?? 0) + 1);
  const items = ((data as Category[]) ?? []).map((c) => ({ ...c, product_count: counts.get(c.id) ?? 0 }));
  return (
    <>
      <AdminTitle title="الأقسام" description="أقسام المتجر تظهر في القائمة العلوية والصفحة الرئيسية وفلتر المنتجات" />
      <TaxonomyManager kind="categories" items={items} />
    </>
  );
}
