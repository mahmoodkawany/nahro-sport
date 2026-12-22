import { PagesList } from "@/components/admin/pages-list";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Page } from "@/lib/types";

export const metadata = { title: "الصفحات" };

export default async function PagesAdmin() {
  await requireStaff("pages");
  const sb = await createClient();
  const { data } = await sb.from("pages").select("*").order("created_at");
  const order = { home: 0, about: 1, contact: 2, custom: 3 } as const;
  const pages = ((data as Page[]) ?? []).sort((a, b) => order[a.kind] - order[b.kind]);
  return (
    <>
      <AdminTitle title="الصفحات" description="عدّل محتوى الصفحات بالأقسام، وأنشئ صفحات جديدة" />
      <PagesList pages={pages} />
    </>
  );
}
