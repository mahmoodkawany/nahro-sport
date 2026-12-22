import { AdminShell } from "@/components/admin/shell";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: { default: "لوحة التحكم", template: "%s — لوحة التحكم" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  const sb = await createClient();
  const [settings, orders, messages] = await Promise.all([
    getSettings(),
    can(session.permissions, "orders") ? sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can(session.permissions, "messages")
      ? sb.from("messages").select("id", { count: "exact", head: true }).eq("is_read", false).eq("is_archived", false)
      : null,
  ]);
  return (
    <AdminShell
      user={{ name: session.staff.display_name || session.email, email: session.email, role: session.roleName }}
      permissions={session.permissions}
      badges={{ orders: orders?.count ?? 0, messages: messages?.count ?? 0 }}
      storeName={settings.store_name}
    >
      {children}
    </AdminShell>
  );
}
