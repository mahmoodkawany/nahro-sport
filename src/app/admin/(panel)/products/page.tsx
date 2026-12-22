import { Plus } from "lucide-react";
import Link from "next/link";
import { ListToolbar, Pager } from "@/components/admin/list-toolbar";
import { ProductsTable } from "@/components/admin/products/table";
import { AdminTitle } from "@/components/admin/title";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth";
import { searchTerm } from "@/lib/catalog";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { CatalogProduct, Category } from "@/lib/types";

export const metadata = { title: "المنتجات" };
const PER = 20;

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("products");
  const sp = await searchParams;
  const sb = await createClient();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  let q = sb.from("catalog_products").select("*", { count: "exact" });
  const term = searchTerm(sp.q ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,sku.ilike.%${term}%,slug.ilike.%${term}%`);
  if (sp.category) q = sp.category === "none" ? q.is("category_id", null) : q.eq("category_id", sp.category);
  switch (sp.status) {
    case "active":
      q = q.eq("is_active", true);
      break;
    case "inactive":
      q = q.eq("is_active", false);
      break;
    case "featured":
      q = q.eq("is_featured", true);
      break;
    case "bestseller":
      q = q.eq("is_bestseller", true);
      break;
    case "out":
      q = q.lte("stock", 0);
      break;
    case "sale":
      q = q.eq("on_sale", true);
      break;
  }
  const [{ data, count, error }, { data: cats }, settings] = await Promise.all([
    q.order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1),
    sb.from("categories").select("id, name").order("sort_order"),
    getSettings(),
  ]);
  const total = count ?? 0;
  return (
    <>
      <AdminTitle
        title="المنتجات"
        description="أضف المنتجات وعدّل أسعارها وكمياتها وصورها"
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus /> منتج جديد
            </Link>
          </Button>
        }
      />
      <ListToolbar
        placeholder="ابحث بالاسم أو رمز المنتج…"
        filters={[
          { name: "category", label: "كل الأقسام", options: [...((cats as Pick<Category, "id" | "name">[]) ?? []).map((c) => ({ value: c.id, label: c.name })), { value: "none", label: "بدون قسم" }] },
          {
            name: "status",
            label: "كل الحالات",
            options: [
              { value: "active", label: "منشور" },
              { value: "inactive", label: "مخفي" },
              { value: "featured", label: "مميز" },
              { value: "bestseller", label: "الأكثر مبيعاً" },
              { value: "sale", label: "عليه خصم" },
              { value: "out", label: "نفدت الكمية" },
            ],
          },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-6 text-center text-sm text-red-700">تعذّر تحميل المنتجات. حدّث الصفحة.</p>
      ) : (
        <ProductsTable items={(data as CatalogProduct[]) ?? []} currency={settings.currency_label} filtered={Boolean(term || sp.category || sp.status)} />
      )}
      <Pager page={page} pages={Math.ceil(total / PER)} total={total} />
    </>
  );
}
