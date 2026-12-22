import { redirect } from "next/navigation";
import { AuthShell } from "@/components/admin/auth-shell";
import { LoginForm } from "@/components/admin/auth-forms";
import { getStaffSession } from "@/lib/auth";
import { isConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "تسجيل الدخول — لوحة التحكم", robots: { index: false } };

export default async function LoginPage() {
  if (!isConfigured)
    return (
      <AuthShell title="الموقع غير متصل بقاعدة البيانات" subtitle="أضف متغيرات Supabase في إعدادات الاستضافة ثم أعد النشر." >
        <p className="text-sm text-zinc-500">NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</p>
      </AuthShell>
    );
  if (await getStaffSession()) redirect("/admin");
  const sb = await createClient();
  const { data: setupNeeded } = await sb.rpc("setup_needed");
  if (setupNeeded) redirect("/admin/setup");
  return (
    <AuthShell title="تسجيل الدخول" subtitle="لوحة تحكم المتجر">
      <LoginForm />
    </AuthShell>
  );
}
