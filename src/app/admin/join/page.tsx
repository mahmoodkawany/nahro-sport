import { AuthShell } from "@/components/admin/auth-shell";
import { JoinForm } from "@/components/admin/auth-forms";

export const metadata = { title: "الانضمام إلى لوحة التحكم", robots: { index: false } };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <AuthShell title="تفعيل الحساب" subtitle="استخدم البريد ورمز الدعوة (أو رمز إعادة التعيين) الذي أرسله لك مالك المتجر، ثم اختر كلمة المرور.">
      <JoinForm initialEmail={email ?? ""} />
    </AuthShell>
  );
}
