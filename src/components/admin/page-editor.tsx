"use client";
import { ArrowRight, ChevronDown, Copy, Eye, EyeOff, ExternalLink, LayoutTemplate, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { arabicError } from "@/lib/errors";
import { pageHref } from "@/lib/links";
import { defaultSectionData, SECTION_TYPES, sectionImagePaths, sectionLabel, type SectionType } from "@/lib/sections";
import { isValidSlug, slugify } from "@/lib/slug";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Page, PageSection } from "@/lib/types";
import { removeImages } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { SectionFields, sectionSummary } from "./section-fields";
import { SortableList } from "./sortable";

type Draft = { key: string; type: string; data: Record<string, unknown>; is_visible: boolean };

const withKeys = (data: Record<string, unknown>) => {
  const out = { ...data };
  for (const k of ["items", "images"]) if (Array.isArray(out[k])) out[k] = (out[k] as Record<string, unknown>[]).map((x) => ({ ...x, _k: x._k ?? crypto.randomUUID() }));
  return out;
};
const withoutKeys = (data: Record<string, unknown>) => {
  const out = { ...data };
  for (const k of ["items", "images"])
    if (Array.isArray(out[k]))
      out[k] = (out[k] as Record<string, unknown>[]).map(({ _k, ...rest }) => {
        void _k;
        return rest;
      });
  return out;
};

export function PageEditor({ page, sections, categories }: { page: Page; sections: PageSection[]; categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const system = page.kind !== "custom";
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [status, setStatus] = useState(page.status);
  const [seoTitle, setSeoTitle] = useState(page.seo_title ?? "");
  const [seoDesc, setSeoDesc] = useState(page.seo_description ?? "");
  const [inHeader, setInHeader] = useState(page.show_in_header);
  const [inFooter, setInFooter] = useState(page.show_in_footer);
  const initial = useMemo(() => sections.map((s) => ({ key: s.id, type: s.type, data: withKeys(s.data), is_visible: s.is_visible })), [sections]);
  const [items, setItems] = useState<Draft[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const touch = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setDirty(true);
  };
  const update = (key: string, patch: Partial<Draft>) => {
    setItems((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    setDirty(true);
  };

  const add = (type: SectionType) => {
    const key = crypto.randomUUID();
    setItems((l) => [...l, { key, type, data: withKeys(defaultSectionData(type) as Record<string, unknown>), is_visible: true }]);
    setOpen(key);
    setAdding(false);
    setDirty(true);
    setTimeout(() => document.getElementById(`sec-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };
  const duplicate = (s: Draft) => {
    const key = crypto.randomUUID();
    // pictures are shared: a file is only removed from storage once no section on the page uses it
    const copy = { ...s, key, data: withKeys(withoutKeys(structuredClone(s.data))) };
    setItems((l) => {
      const i = l.findIndex((x) => x.key === s.key);
      return [...l.slice(0, i + 1), copy, ...l.slice(i + 1)];
    });
    setDirty(true);
    toast.success("تم نسخ القسم");
  };

  const href = pageHref({ kind: page.kind, slug: system ? page.slug : slug });
  const previewHref = system ? href : `${href}?preview=1`;

  const save = async () => {
    const s = system ? page.slug : slug;
    if (!title.trim()) return toast.error("اكتب عنوان الصفحة.");
    if (!system && !isValidSlug(s)) return toast.error("رابط الصفحة يجب أن يحتوي حروفاً وأرقاماً وشرطات فقط.");
    setSaving(true);
    const sb = supabaseBrowser();
    const { error: e1 } = await sb
      .from("pages")
      .update({
        title: title.trim(),
        slug: s,
        status: system ? "published" : status,
        seo_title: seoTitle.trim() || null,
        seo_description: seoDesc.trim() || null,
        show_in_header: system ? false : inHeader,
        show_in_footer: system ? false : inFooter,
        published_at: (system ? "published" : status) === "published" ? (page.published_at ?? new Date().toISOString()) : page.published_at,
      })
      .eq("id", page.id);
    const { error: e2 } = e1 ? { error: null } : await sb.rpc("save_page_sections", { p_page: page.id, p_sections: items.map((x) => ({ type: x.type, data: withoutKeys(x.data), is_visible: x.is_visible })) });
    if (e1 || e2) {
      setSaving(false);
      toast.error(arabicError(e1 ?? e2, "تعذّر حفظ الصفحة."));
      return;
    }
    const before = new Set(sections.flatMap((x) => sectionImagePaths(x.data)));
    const after = new Set(items.flatMap((x) => sectionImagePaths(x.data)));
    await removeImages([...before].filter((p) => !after.has(p)));
    setSaving(false);
    setDirty(false);
    toast.success("تم حفظ الصفحة");
    router.refresh();
  };

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={page.kind === "home" ? "/admin" : "/admin/pages"} className="grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-mist" aria-label="رجوع">
            <ArrowRight className="size-5" />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black">
              {page.kind === "home" ? "الصفحة الرئيسية" : title || "صفحة"}
              {!system && <Badge tone={status === "published" ? "green" : "neutral"}>{status === "published" ? "منشورة" : "مسودة"}</Badge>}
            </h1>
            <p className="text-sm text-zinc-500" dir="auto">
              {href}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href={previewHref} target="_blank">
              <ExternalLink /> {dirty ? "معاينة آخر حفظ" : "معاينة"}
            </Link>
          </Button>
          <Button onClick={save} loading={saving}>
            {!saving && <Save />} حفظ {dirty && "•"}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-extrabold">أقسام الصفحة</h2>
            <Button variant="dark" size="sm" onClick={() => setAdding(true)}>
              <Plus /> إضافة قسم
            </Button>
          </div>
          {items.length ? (
            <SortableList
              items={items}
              getId={(s) => s.key}
              onReorder={(next) => {
                setItems(next);
                setDirty(true);
              }}
              className="space-y-2.5"
              render={(s, handle, i) => (
                <div id={`sec-${s.key}`} className={cn("rounded-2xl border bg-white transition", open === s.key ? "border-ink shadow-lg" : "border-line", !s.is_visible && "opacity-60")}>
                  <div className="flex items-center gap-2 p-2.5">
                    {handle}
                    <span className="num grid size-7 shrink-0 place-items-center rounded-lg bg-mist text-xs font-bold">{i + 1}</span>
                    <button className="min-w-0 flex-1 text-right" onClick={() => setOpen(open === s.key ? null : s.key)} aria-expanded={open === s.key}>
                      <span className="block text-xs font-bold text-zinc-500">{sectionLabel(s.type)}</span>
                      <span className="block truncate text-sm font-bold">{sectionSummary(s.type, s.data)}</span>
                    </button>
                    {!s.is_visible && <Badge>مخفي</Badge>}
                    <button
                      onClick={() => update(s.key, { is_visible: !s.is_visible })}
                      className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-mist hover:text-ink"
                      title={s.is_visible ? "إخفاء" : "إظهار"}
                      aria-label={s.is_visible ? "إخفاء القسم" : "إظهار القسم"}
                    >
                      {s.is_visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>
                    <button onClick={() => duplicate(s)} className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-mist hover:text-ink" title="نسخ" aria-label="نسخ القسم">
                      <Copy className="size-4" />
                    </button>
                    <button onClick={() => setDel(s)} className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="حذف" aria-label="حذف القسم">
                      <Trash2 className="size-4" />
                    </button>
                    <button onClick={() => setOpen(open === s.key ? null : s.key)} className="grid size-8 place-items-center rounded-lg hover:bg-mist" aria-label="فتح">
                      <ChevronDown className={cn("size-4 transition", open === s.key && "rotate-180")} />
                    </button>
                  </div>
                  {open === s.key && (
                    <div className="border-t border-line p-4">
                      <SectionFields type={s.type} data={s.data} onChange={(d) => update(s.key, { data: d })} categories={categories} />
                    </div>
                  )}
                </div>
              )}
            />
          ) : (
            <EmptyState
              icon={<LayoutTemplate />}
              title="الصفحة فارغة"
              text="أضف أقساماً مثل واجهة رئيسية أو نص أو صور أو منتجات."
              action={
                <Button onClick={() => setAdding(true)}>
                  <Plus /> إضافة أول قسم
                </Button>
              }
              className="bg-white"
            />
          )}
          {items.length > 1 && <p className="mt-3 text-xs text-zinc-500">اسحب الأقسام لتغيير ترتيبها. الأقسام المخفية لا تظهر للزوار.</p>}
        </div>

        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <h2 className="font-extrabold">إعدادات الصفحة</h2>
            <Field label="عنوان الصفحة" htmlFor="pg-title">
              <Input id="pg-title" value={title} onChange={(e) => touch(setTitle)(e.target.value)} />
            </Field>
            {!system && (
              <>
                <Field label="الرابط" hint={`/p/${slug || "…"}`} htmlFor="pg-slug">
                  <Input id="pg-slug" value={slug} onChange={(e) => touch(setSlug)(slugify(e.target.value) || e.target.value)} dir="auto" />
                </Field>
                <Switch
                  checked={status === "published"}
                  onChange={(v) => touch(setStatus)(v ? "published" : "draft")}
                  label="منشورة"
                  description="المسودة لا يراها الزوار (يمكنك معاينتها)"
                />
                <Switch checked={inHeader} onChange={touch(setInHeader)} label="إظهار في القائمة العلوية" />
                <Switch checked={inFooter} onChange={touch(setInFooter)} label="إظهار في الفوتر" />
              </>
            )}
          </Card>
          <Card className="space-y-4 p-5">
            <h2 className="font-extrabold">تحسين الظهور في محركات البحث (SEO)</h2>
            <Field label="عنوان SEO" hint={`${seoTitle.length}/60 حرفاً`} htmlFor="pg-seo-t">
              <Input id="pg-seo-t" value={seoTitle} onChange={(e) => touch(setSeoTitle)(e.target.value)} placeholder={title} />
            </Field>
            <Field label="وصف SEO" hint={`${seoDesc.length}/160 حرفاً`} htmlFor="pg-seo-d">
              <Textarea id="pg-seo-d" value={seoDesc} onChange={(e) => touch(setSeoDesc)(e.target.value)} rows={3} className="min-h-0" />
            </Field>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 p-3 backdrop-blur lg:hidden">
        <Button onClick={save} loading={saving} className="w-full" size="lg">
          {!saving && <Save />} حفظ الصفحة {dirty && "•"}
        </Button>
      </div>

      <Dialog open={adding} onOpenChange={setAdding} title="إضافة قسم" className="max-w-2xl">
        <div className="grid gap-2 sm:grid-cols-2">
          {SECTION_TYPES.map((s) => (
            <button key={s.type} onClick={() => add(s.type)} className="rounded-2xl border border-line p-4 text-right transition hover:border-accent hover:bg-accent-soft">
              <span className="block font-extrabold">{s.label}</span>
              <span className="mt-1 block text-xs leading-5 text-zinc-500">{s.hint}</span>
            </button>
          ))}
        </div>
      </Dialog>
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف القسم"
        text={`سيُحذف قسم «${del ? sectionLabel(del.type) : ""}» من الصفحة عند الحفظ.`}
        onConfirm={() => {
          if (del) {
            setItems((l) => l.filter((x) => x.key !== del.key));
            setDirty(true);
          }
          setDel(null);
        }}
      />
    </div>
  );
}
