import { ListToolbar } from "@/components/admin/list-toolbar";
import { MessagesInbox } from "@/components/admin/messages";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { searchTerm } from "@/lib/catalog";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/lib/types";

export const metadata = { title: "الرسائل" };

export default async function MessagesAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("messages");
  const sp = await searchParams;
  const sb = await createClient();
  let q = sb.from("messages").select("*");
  if (sp.box === "archived") q = q.eq("is_archived", true);
  else {
    q = q.eq("is_archived", false);
    if (sp.box === "unread") q = q.eq("is_read", false);
  }
  const term = searchTerm(sp.q ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%,subject.ilike.%${term}%,body.ilike.%${term}%`);
  const [{ data }, unread, s] = await Promise.all([
    q.order("created_at", { ascending: false }).limit(200),
    sb.from("messages").select("id", { count: "exact", head: true }).eq("is_read", false).eq("is_archived", false),
    getSettings(),
  ]);
  return (
    <>
      <AdminTitle title="الرسائل" description="رسائل نموذج «تواصل معنا»" />
      <ListToolbar
        placeholder="ابحث في الرسائل…"
        tabs={{
          name: "box",
          options: [
            { value: "", label: "الوارد" },
            { value: "unread", label: "غير مقروءة", count: unread.count ?? 0 },
            { value: "archived", label: "الأرشيف" },
          ],
        }}
      />
      <MessagesInbox messages={(data as Message[]) ?? []} storeName={s.store_name} />
    </>
  );
}
