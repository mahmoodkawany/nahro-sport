"use client";
import { ExternalLink, FolderTree, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ICONS, Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import { Badge, EmptyState } from "@/components/ui/misc";
import { isValidSlug, slugify } from "@/lib/slug";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Brand, Category } from "@/lib/types";
import { removeImages } from "@/lib/upload";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { ImageField, type ImageValue } from "./image-field";
import { SortableList } from "./sortable";

type Kind = "categories" | "brands";
type Row = (Category | Brand) & { product_count?: number };

export function TaxonomyManager({ kind, items: initial }: { kind: Kind; items: Row[] }) {
  const isCat = kind === "categories";
  const { run, busy } = useAction();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  useEffect(() => setItems(initial), [initial]);
  const sb = supabaseBrowser();
  const noun = isCat ? "القسم" : "العلامة التجارية";

  const reorder = (next: Row[]) => {
    setItems(next);
    run("order", async () => {
      const results = await Promise.all(next.map((c, i) => sb.from(kind).update({ sort_order: i + 1 }).eq("id", c.id)));
      return { error: results.find((r) => r.error)?.error ?? null };
    }, { success: "تم حفظ الترتيب" });
  };

  const toggle = (row: Row, v: boolean) =>
    run(`t-${row.id}`, async () => sb.from(kind).update({ is_active: v }).eq("id", row.id), { success: v ? "أصبح ظاهراً في الموقع" : "تم الإخفاء من الموقع" });

  const remove = async () => {
    if (!del) return;
    const path = isCat ? (del as Category).image_path : (del as Brand).logo_path;
    const ok = await run(`d-${del.id}`, async () => {
      const r = await sb.from(kind).delete().eq("id", del.id);
      if (!r.error) await removeImages([path]);
      return r;
    }, { success: `تم حذف ${noun}` });
    if (ok) setDel(null);
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus /> {isCat ? "قسم جديد" : "علامة جديدة"}
        </Button>
      </div>
      {items.length ? (
        <SortableList
          items={items}
          getId={(r) => r.id}
          onReorder={reorder}
          className="space-y-2"
          render={(r, handle) => {
            const img = isCat ? (r as Category).image_url : (r as Brand).logo_url;
            return (
              <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                {handle}
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" className={cn("size-full", isCat ? "object-cover" : "object-contain p-1.5")} />
                  ) : isCat ? (
                    <Icon name={(r as Category).icon} className="size-5" />
                  ) : (
                    <Tags className="size-5 text-zinc-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.name}</p>
                  <p className="truncate text-xs text-zinc-500">
                    <span dir="auto">{r.slug}</span>
                    {r.product_count != null && <> · {r.product_count} منتج</>}
                  </p>
                </div>
                {!r.is_active && <Badge>مخفي</Badge>}
                <Switch checked={r.is_active} onChange={(v) => toggle(r, v)} disabled={busy === `t-${r.id}`} />
                {isCat && r.is_active && (
                  <Button asChild variant="ghost" size="icon-sm" title="عرض في الموقع">
                    <Link href={`/categories/${encodeURIComponent(r.slug)}`} target="_blank" aria-label="عرض في الموقع">
                      <ExternalLink />
                    </Link>
                  </Button>
                )}
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(r)} aria-label="تعديل">
                  <Pencil />
                </Button>
                <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(r)} aria-label="حذف">
                  <Trash2 />
                </Button>
              </div>
            );
          }}
        />
      ) : (
        <EmptyState
          icon={isCat ? <FolderTree /> : <Tags />}
          title={isCat ? "لا توجد أقسام" : "لا توجد علامات تجارية"}
          text={isCat ? "أضف أقسام المتجر لتنظيم المنتجات." : "أضف العلامات التجارية لتظهر في فلتر المنتجات وصفحة المنتج."}
          className="bg-white"
        />
      )}
      {items.length > 1 && <p className="mt-3 text-xs text-zinc-500">اسحب العناصر لتغيير ترتيب ظهورها في الموقع.</p>}

      {editing && <EditDialog kind={kind} row={editing === "new" ? null : editing} count={items.length} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title={`حذف ${noun}`}
        text={
          <>
            سيتم حذف «{del?.name}». المنتجات المرتبطة {del?.product_count ? `(${del.product_count})` : ""} لن تُحذف، لكنها ستصبح بدون {isCat ? "قسم" : "علامة"}.
          </>
        }
        onConfirm={remove}
        loading={busy === `d-${del?.id}`}
      />
    </>
  );
}

function EditDialog({ kind, row, count, onClose }: { kind: Kind; row: Row | null; count: number; onClose: () => void }) {
  const isCat = kind === "categories";
  const { run, busy } = useAction();
  const [name, setName] = useState(row?.name ?? "");
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(row));
  const [description, setDescription] = useState(isCat ? ((row as Category | null)?.description ?? "") : "");
  const [icon, setIcon] = useState(isCat ? ((row as Category | null)?.icon ?? "sparkles") : "");
  const initialImage: ImageValue = isCat
    ? (row as Category | null)?.image_url
      ? { url: (row as Category).image_url!, path: (row as Category).image_path }
      : null
    : (row as Brand | null)?.logo_url
      ? { url: (row as Brand).logo_url!, path: (row as Brand).logo_path }
      : null;
  const [image, setImage] = useState<ImageValue>(initialImage);
  const [active, setActive] = useState(row?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const s = slugTouched ? slug : slugify(name);

  const save = async () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 1) e.name = "اكتب الاسم.";
    if (!s || !isValidSlug(s)) e.slug = "الرابط يجب أن يحتوي حروفاً وأرقاماً وشرطات فقط.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const payload: Record<string, unknown> = isCat
      ? { name: name.trim(), slug: s, description: description.trim(), icon, image_url: image?.url ?? null, image_path: image?.path ?? null, is_active: active }
      : { name: name.trim(), slug: s, logo_url: image?.url ?? null, logo_path: image?.path ?? null, is_active: active };
    const sb = supabaseBrowser();
    const ok = await run("save", async () => {
      const r = row ? await sb.from(kind).update(payload).eq("id", row.id) : await sb.from(kind).insert({ ...payload, sort_order: count + 1 });
      if (!r.error && initialImage?.path && initialImage.url !== image?.url) await removeImages([initialImage.path]);
      return r;
    }, { success: row ? "تم حفظ التغييرات" : "تمت الإضافة" });
    if (ok) onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={row ? `تعديل ${isCat ? "القسم" : "العلامة"}` : isCat ? "قسم جديد" : "علامة تجارية جديدة"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button onClick={save} loading={busy === "save"}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="الاسم" error={errors.name} htmlFor="t-name">
          <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-invalid={!!errors.name} />
        </Field>
        <Field label="الرابط" error={errors.slug} hint={isCat ? `/categories/${s || "…"}` : undefined} htmlFor="t-slug">
          <Input
            id="t-slug"
            value={s}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value) || e.target.value);
            }}
            dir="auto"
            aria-invalid={!!errors.slug}
          />
        </Field>
        {isCat && (
          <Field label="وصف قصير (اختياري)" htmlFor="t-desc">
            <Textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="min-h-0" />
          </Field>
        )}
        <Field label={isCat ? "صورة القسم (اختياري)" : "شعار العلامة (اختياري)"}>
          <ImageField value={image} onChange={setImage} folder={kind} aspect={isCat ? "aspect-[16/9]" : "aspect-[3/1]"} contain={!isCat} />
        </Field>
        {isCat && (
          <Field label="أيقونة (تظهر عند عدم وجود صورة)">
            <div className="scroll-thin grid max-h-44 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl border border-line p-2 sm:grid-cols-8">
              {Object.entries(ICONS).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIcon(k)}
                  title={v.label}
                  aria-label={v.label}
                  aria-pressed={icon === k}
                  className={cn("grid aspect-square place-items-center rounded-lg transition", icon === k ? "bg-ink text-white" : "hover:bg-mist")}
                >
                  <v.icon className="size-5" />
                </button>
              ))}
            </div>
          </Field>
        )}
        <Switch checked={active} onChange={setActive} label="ظاهر في الموقع" />
      </div>
    </Dialog>
  );
}
