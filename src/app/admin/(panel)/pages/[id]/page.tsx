import { notFound, redirect } from "next/navigation";
import { PageEditor } from "@/components/admin/page-editor";
import { requireStaff } from "@/lib/auth";
import { loadPageForEditor } from "@/lib/page-editor-data";

export const metadata = { title: "تحرير الصفحة" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("pages");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await loadPageForEditor({ id });
  if (!r) notFound();
  if (r.page.kind === "home") redirect("/admin/home");
  return <PageEditor key={r.page.updated_at} page={r.page} sections={r.sections} categories={r.categories} />;
}
