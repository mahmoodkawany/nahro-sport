import { redirect } from "next/navigation";
import { AuthShell } from "@/components/admin/auth-shell";
import { SetupForm } from "@/components/admin/auth-forms";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "إعداد لوحة التحكم", robots: { index: false } };

export default async function SetupPage() {
  const sb = await createClient();
  const { data: setupNeeded } = await sb.rpc("setup_needed");
  if (!setupNeeded) redirect("/admin/login");
  return (
    <AuthShell title="إنشاء حساب المالك" subtitle="خطوة لمرة واحدة: أنشئ حساب مالك المتجر باستخدام رمز الإعداد.">
      <SetupForm />
    </AuthShell>
  );
}
