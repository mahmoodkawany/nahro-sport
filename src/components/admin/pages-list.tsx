"use client";
import { ExternalLink, FileText, Home, Info, Mail, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Switch } from "@/components/ui/field";
import { Badge } from "@/components/ui/misc";
import { formatDate } from "@/lib/format";
import { pageHref } from "@/lib/links";
import { isValidSlug, slugify } from "@/lib/slug";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Page } from "@/lib/types";
import { removeImages } from "@/lib/upload";
import { sectionImagePaths } from "@/lib/sections";
import { useAction } from "@/lib/use-action";

const ICON = { home: Home, about: Info, contact: Mail, custom: FileText };

export function PagesList({ pages }: { pages: Page[] }) {
  const router = useRouter();
  const { run, busy } = useAction();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [del, setDel] = useState<Page | null>(null);
  const sb = supabaseBrowser();
  const s = slugTouched ? slug : slugify(title);

  const create = async () => {
    if (!title.trim() || !isValidSlug(s)) return;
    let id: string | null = null;
    const ok = await run("create", async () => {
      const r = await sb.from("pages").insert({ title: title.trim(), slug: s, kind: "custom", status: "draft" }).select("id").single();
      id = r.data?.id ?? null;
      return r;
    }, { success: "تم إنشاء الصفحة (مسودة)", refresh: false });
    if (ok && id) router.push(`/admin/pages/${id}`);
  };

  const toggle = (p: Page, v: boolean) =>
    run(`t-${p.id}`, async () => sb.from("pages").update({ status: v ? "published" : "draft", published_at: v ? (p.published_at ?? new Date().toISOString()) : p.published_at }).eq("id", p.id), {
      success: v ? "تم نشر الصفحة" : "أصبحت الصفحة مسودة",
    });

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus /> صفحة جديدة
        </Button>
      </div>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {pages.map((p) => {
          const Ico = ICON[p.kind];
          const edit = p.kind === "home" ? "/admin/home" : `/admin/pages/${p.id}`;
          const href = pageHref(p);
          return (
            <div key={p.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mist">
                <Ico className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={edit} className="font-bold hover:text-accent">
                  {p.title}
                </Link>
                <p className="text-xs text-zinc-500" dir="auto">
                  {href} · آخر تعديل {formatDate(p.updated_at)}
                </p>
              </div>
              {p.kind !== "custom" ? (
                <Badge tone="dark">صفحة أساسية</Badge>
              ) : (
                <Switch checked={p.status === "published"} onChange={(v) => toggle(p, v)} disabled={busy === `t-${p.id}`} label={<span className="text-xs">{p.status === "published" ? "منشورة" : "مسودة"}</span>} />
              )}
              <div className="flex gap-1">
                <Button asChild variant="ghost" size="icon-sm" title="معاينة">
                  <Link href={p.kind === "custom" ? `${href}?preview=1` : href} target="_blank" aria-label="معاينة">
                    <ExternalLink />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="icon-sm" title="تحرير">
                  <Link href={edit} aria-label="تحرير">
                    <Pencil />
                  </Link>
                </Button>
                {p.kind === "custom" && (
                  <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(p)} aria-label="حذف">
                    <Trash2 />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={creating}
        onOpenChange={setCreating}
        title="صفحة جديدة"
        description="تُنشأ كمسودة، أضف أقسامها ثم انشرها."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              إلغاء
            </Button>
            <Button onClick={create} loading={busy === "create"} disabled={!title.trim() || !isValidSlug(s)}>
              إنشاء
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="عنوان الصفحة" htmlFor="np-title">
            <Input id="np-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="مثال: سياسة الاستبدال" />
          </Field>
          <Field label="الرابط" hint={`/p/${s || "…"}`} htmlFor="np-slug">
            <Input
              id="np-slug"
              value={s}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value) || e.target.value);
              }}
              dir="auto"
            />
          </Field>
        </div>
      </Dialog>
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف الصفحة"
        text={`سيتم حذف «${del?.title}» وكل أقسامها نهائياً، وتُزال من القوائم.`}
        loading={busy === `d-${del?.id}`}
        onConfirm={async () => {
          if (!del) return;
          const ok = await run(`d-${del.id}`, async () => {
            const { data: secs } = await sb.from("page_sections").select("data").eq("page_id", del.id);
            const r = await sb.from("pages").delete().eq("id", del.id);
            if (!r.error) await removeImages((secs ?? []).flatMap((x) => sectionImagePaths(x.data as Record<string, unknown>)));
            return r;
          }, { success: "تم حذف الصفحة" });
          if (ok) setDel(null);
        }}
      />
    </>
  );
}
