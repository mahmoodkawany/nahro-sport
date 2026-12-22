import { MenuEditor } from "@/components/admin/menu-editor";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";
import { loadMenuEditor } from "@/lib/menu-data";

export const metadata = { title: "القوائم" };

export default async function MenusAdmin() {
  await requireStaff("menus");
  const [header, footer] = await Promise.all([loadMenuEditor("header"), loadMenuEditor("footer")]);
  return (
    <>
      <AdminTitle title="القوائم" description="روابط القائمة العلوية وروابط الفوتر — اسحب لتغيير الترتيب" />
      <h2 className="mb-3 font-extrabold">القائمة العلوية (الهيدر)</h2>
      <MenuEditor location="header" {...header} />
      <h2 className="mt-8 mb-3 font-extrabold">روابط الفوتر</h2>
      <MenuEditor location="footer" {...footer} />
    </>
  );
}
