import { SettingsForm } from "@/components/admin/settings-form";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";

export const metadata = { title: "إعدادات الموقع" };

export default async function SettingsAdmin() {
  await requireStaff("settings");
  const s = await getSettings();
  return (
    <>
      <AdminTitle title="إعدادات الموقع" description="الاسم والشعار والتواصل والتوصيل والألوان وتحسين الظهور" />
      <SettingsForm key={s.updated_at} settings={s} mode="general" />
    </>
  );
}
