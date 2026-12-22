import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/products/form";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Brand, Category, Product, ProductImage } from "@/lib/types";

export const metadata = { title: "تعديل المنتج" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("products");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await createClient();
  const [{ data: product }, { data: images }, { data: cats }, { data: brands }, s] = await Promise.all([
    sb.from("products").select("*").eq("id", id).maybeSingle(),
    sb.from("product_images").select("*").eq("product_id", id).order("is_primary", { ascending: false }).order("sort_order"),
    sb.from("categories").select("*").order("sort_order"),
    sb.from("brands").select("*").order("sort_order"),
    getSettings(),
  ]);
  if (!product) notFound();
  return (
    <ProductForm
      key={(product as Product).updated_at}
      initial={{ ...(product as Product), images: ((images as ProductImage[]) ?? []).map((i) => ({ url: i.url, path: i.path })) }}
      categories={(cats as Category[]) ?? []}
      brands={(brands as Brand[]) ?? []}
      currency={s.currency_label}
    />
  );
}
