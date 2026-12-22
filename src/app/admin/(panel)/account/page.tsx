import { AccountForm } from "@/components/admin/account";
import { AdminTitle } from "@/components/admin/title";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "حسابي" };

export default async function AccountPage() {
  const s = await requireStaff();
  return (
    <>
      <AdminTitle title="حسابي" description="اسمك في لوحة التحكم وكلمة المرور" />
      <AccountForm email={s.email} name={s.staff.display_name} role={s.roleName} />
    </>
  );
}
