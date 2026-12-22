import { NextResponse } from "next/server";
import { searchTerm } from "@/lib/catalog";
import { isConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const term = searchTerm(new URL(req.url).searchParams.get("q") ?? "").slice(0, 60);
  if (term.length < 2 || !isConfigured) return NextResponse.json({ products: [], categories: [], currency: "د.ع" });
  const sb = await createClient();
  const like = `%${term}%`;
  const [products, categories, settings] = await Promise.all([
    sb
      .from("catalog_products")
      .select("slug, name, image_url, final_price, price, on_sale, category_name")
      .eq("is_active", true)
      .or(`name.ilike.${like},description.ilike.${like},brand_name.ilike.${like},category_name.ilike.${like}`)
      .order("is_featured", { ascending: false })
      .order("sold_count", { ascending: false })
      .limit(6),
    sb.from("categories").select("slug, name").eq("is_active", true).ilike("name", like).limit(4),
    sb.from("site_settings").select("currency_label").eq("id", 1).maybeSingle(),
  ]);
  if (products.error) return NextResponse.json({ error: "search_failed" }, { status: 500 });
  return NextResponse.json(
    { products: products.data ?? [], categories: categories.data ?? [], currency: settings.data?.currency_label ?? "د.ع" },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
  );
}
