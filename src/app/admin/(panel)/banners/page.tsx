import { BannersManager } from "@/components/admin/banners";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Banner } from "@/lib/types";

export const metadata = { title: "البنرات" };

export default async function BannersAdmin() {
  await requireStaff("banners");
  const sb = await createClient();
  const { data } = await sb.from("banners").select("*").order("sort_order");
  return (
    <>
      <AdminTitle title="البنرات" description="تظهر في قسم «بانر إعلاني» بالصفحة الرئيسية وأعلى صفحة المنتجات" />
      <BannersManager banners={(data as Banner[]) ?? []} />
    </>
  );
}
