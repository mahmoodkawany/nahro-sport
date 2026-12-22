import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isConfigured } from "./env";
import { can, type Permission } from "./permissions";
import { createClient } from "./supabase/server";
import type { Staff } from "./types";

export type StaffSession = { userId: string; email: string; staff: Staff; roleName: string; permissions: string[] };

/** The signed-in, active staff member (or null). Verified with the auth server, not just the cookie. */
export const getStaffSession = cache(async (): Promise<StaffSession | null> => {
  if (!isConfigured) return null;
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb
    .from("admin_users")
    .select("*, role:roles(name, permissions)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!data) return null;
  const role = data.role as { name: string; permissions: string[] } | null;
  return {
    userId: user.id,
    email: user.email ?? data.email,
    staff: data as Staff,
    roleName: role?.name ?? "",
    permissions: role?.permissions ?? [],
  };
});

/** For admin pages: redirects to login when signed out, and to the dashboard when the role lacks access. */
export async function requireStaff(permission?: Permission): Promise<StaffSession> {
  const s = await getStaffSession();
  if (!s) redirect("/admin/login");
  if (permission && !can(s.permissions, permission)) redirect("/admin?denied=1");
  return s;
}
