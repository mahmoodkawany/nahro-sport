import { PageEditor } from "@/components/admin/page-editor";
import { EmptyState } from "@/components/ui/misc";
import { requireStaff } from "@/lib/auth";
import { loadPageForEditor } from "@/lib/page-editor-data";

export const metadata = { title: "الصفحة الرئيسية" };

export default async function HomeEditor() {
  await requireStaff("home");
  const r = await loadPageForEditor({ kind: "home" });
  if (!r) return <EmptyState title="الصفحة الرئيسية غير موجودة" text="شغّل ملفات قاعدة البيانات (migrations) أولاً." />;
  return <PageEditor key={r.page.updated_at} page={r.page} sections={r.sections} categories={r.categories} />;
}
