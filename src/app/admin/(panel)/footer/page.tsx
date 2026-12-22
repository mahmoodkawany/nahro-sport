import { MenuEditor } from "@/components/admin/menu-editor";
import { SettingsForm } from "@/components/admin/settings-form";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { loadMenuEditor } from "@/lib/menu-data";
import { can } from "@/lib/permissions";

export const metadata = { title: "الفوتر" };

export default async function FooterAdmin() {
  const session = await requireStaff("footer");
  const [s, menu] = await Promise.all([getSettings(), loadMenuEditor("footer")]);
  return (
    <>
      <AdminTitle title="الفوتر" description="أسفل كل صفحات الموقع: النبذة والروابط والحسابات الاجتماعية" />
      <h2 className="mb-3 font-extrabold">روابط الفوتر</h2>
      {can(session.permissions, "menus") || can(session.permissions, "footer") ? <MenuEditor location="footer" {...menu} /> : null}
      <div className="mt-8">
        <SettingsForm key={s.updated_at} settings={s} mode="footer" />
      </div>
    </>
  );
}
