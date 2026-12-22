import { ProductForm } from "@/components/admin/products/form";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Brand, Category } from "@/lib/types";

export const metadata = { title: "منتج جديد" };

export default async function NewProduct() {
  await requireStaff("products");
  const sb = await createClient();
  const [{ data: cats }, { data: brands }, s] = await Promise.all([
    sb.from("categories").select("*").order("sort_order"),
    sb.from("brands").select("*").order("sort_order"),
    getSettings(),
  ]);
  return <ProductForm categories={(cats as Category[]) ?? []} brands={(brands as Brand[]) ?? []} currency={s.currency_label} />;
}
