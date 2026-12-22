import { UsersManager } from "@/components/admin/users";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Invite, Role, Staff } from "@/lib/types";

export const metadata = { title: "المستخدمون والصلاحيات" };

export default async function UsersAdmin() {
  const session = await requireStaff("users");
  const sb = await createClient();
  const [{ data: staff }, { data: invites }, { data: roles }] = await Promise.all([
    sb.from("admin_users").select("*").order("created_at"),
    sb.from("admin_invites").select("*").order("created_at", { ascending: false }),
    sb.from("roles").select("*").order("is_system", { ascending: false }),
  ]);
  const order = ["owner", "manager", "editor", "sales"];
  const sortedRoles = ((roles as Role[]) ?? []).sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
  return (
    <>
      <AdminTitle title="المستخدمون والصلاحيات" description="ادعُ فريقك وحدد ما يستطيع كل دور الوصول إليه" />
      <UsersManager
        staff={(staff as Staff[]) ?? []}
        invites={(invites as Invite[]) ?? []}
        roles={sortedRoles}
        me={session.userId}
        isOwner={session.permissions.includes("*")}
        siteUrl={SITE_URL}
      />
    </>
  );
}
