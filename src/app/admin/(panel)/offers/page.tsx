import { OffersManager } from "@/components/admin/offers";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "العروض والخصومات" };

export default async function OffersAdmin() {
  await requireStaff("offers");
  const sb = await createClient();
  const [{ data: products }, { data: cats }, s] = await Promise.all([
    sb.from("catalog_products").select("id, name, price, sale_price, sale_ends_at, on_sale, final_price, image_url, category_id, category_name").order("name").limit(2000),
    sb.from("categories").select("id, name").order("sort_order"),
    getSettings(),
  ]);
  return (
    <>
      <AdminTitle title="العروض والخصومات" description="طبّق خصماً بالنسبة على منتجات مختارة أو قسم كامل، مع تاريخ انتهاء اختياري" />
      <OffersManager products={(products as never) ?? []} categories={(cats as { id: string; name: string }[]) ?? []} currency={s.currency_label} />
    </>
  );
}
