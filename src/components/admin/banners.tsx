"use client";
import { Image as ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Badge, EmptyState } from "@/components/ui/misc";
import { formatDate } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Banner } from "@/lib/types";
import { removeImages } from "@/lib/upload";
import { useAction } from "@/lib/use-action";
import { ImageField, type ImageValue } from "./image-field";
import { toLocalInput } from "./products/form";
import { SortableList } from "./sortable";

const PLACEMENTS = { home: "الصفحة الرئيسية", products: "صفحة المنتجات", all: "كل الأماكن" } as const;

function state(b: Banner): { label: string; tone: "green" | "neutral" | "amber" | "red" } {
  const now = Date.now();
  if (!b.is_active) return { label: "متوقف", tone: "neutral" };
  if (b.starts_at && Date.parse(b.starts_at) > now) return { label: `يبدأ ${formatDate(b.starts_at)}`, tone: "amber" };
  if (b.ends_at && Date.parse(b.ends_at) <= now) return { label: "انتهى", tone: "red" };
  return { label: "يظهر الآن", tone: "green" };
}

export function BannersManager({ banners }: { banners: Banner[] }) {
  const { run, busy } = useAction();
  const [items, setItems] = useState(banners);
  const [edit, setEdit] = useState<Banner | "new" | null>(null);
  const [del, setDel] = useState<Banner | null>(null);
  useEffect(() => setItems(banners), [banners]);
  const sb = supabaseBrowser();

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEdit("new")}>
          <Plus /> بانر جديد
        </Button>
      </div>
      {items.length ? (
        <SortableList
          items={items}
          getId={(b) => b.id}
          onReorder={(next) => {
            setItems(next);
            run("order", async () => {
              const r = await Promise.all(next.map((b, i) => sb.from("banners").update({ sort_order: i + 1 }).eq("id", b.id)));
              return { error: r.find((x) => x.error)?.error ?? null };
            }, { success: "تم حفظ الترتيب" });
          }}
          className="space-y-2"
          render={(b, handle) => {
            const st = state(b);
            return (
              <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                {handle}
                <span className="bg-sweep h-14 w-24 shrink-0 overflow-hidden rounded-xl">
                  {b.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.image_url} alt="" className="size-full object-cover" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{b.title || "بدون عنوان"}</p>
                  <p className="text-xs text-zinc-500">
                    {PLACEMENTS[b.placement]}
                    {b.ends_at ? ` · حتى ${formatDate(b.ends_at)}` : ""}
                  </p>
                </div>
                <Badge tone={st.tone}>{st.label}</Badge>
                <Switch
                  checked={b.is_active}
                  onChange={(v) => run(`t-${b.id}`, async () => sb.from("banners").update({ is_active: v }).eq("id", b.id), { success: v ? "تم تفعيل البانر" : "تم إيقاف البانر" })}
                  disabled={busy === `t-${b.id}`}
                />
                <Button variant="ghost" size="icon-sm" onClick={() => setEdit(b)} aria-label="تعديل">
                  <Pencil />
                </Button>
                <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(b)} aria-label="حذف">
                  <Trash2 />
                </Button>
              </div>
            );
          }}
        />
      ) : (
        <EmptyState icon={<ImageIcon />} title="لا توجد بنرات" text="أضف بانراً إعلانياً ليظهر في الصفحة الرئيسية أو صفحة المنتجات." className="bg-white" />
      )}
      {edit && <BannerDialog banner={edit === "new" ? null : edit} count={items.length} onClose={() => setEdit(null)} />}
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف البانر"
        text={`سيتم حذف «${del?.title || "البانر"}» نهائياً.`}
        loading={busy === `d-${del?.id}`}
        onConfirm={async () => {
          if (!del) return;
          const ok = await run(`d-${del.id}`, async () => {
            const r = await sb.from("banners").delete().eq("id", del.id);
            if (!r.error) await removeImages([del.image_path]);
            return r;
          }, { success: "تم حذف البانر" });
          if (ok) setDel(null);
        }}
      />
    </>
  );
}

function BannerDialog({ banner: b, count, onClose }: { banner: Banner | null; count: number; onClose: () => void }) {
  const { run, busy } = useAction();
  const [f, setF] = useState({
    title: b?.title ?? "",
    subtitle: b?.subtitle ?? "",
    button_label: b?.button_label ?? "",
    button_url: b?.button_url ?? "",
    placement: b?.placement ?? "home",
    is_active: b?.is_active ?? true,
    starts_at: b?.starts_at ? toLocalInput(b.starts_at) : "",
    ends_at: b?.ends_at ? toLocalInput(b.ends_at) : "",
  });
  const [image, setImage] = useState<ImageValue>(b?.image_url ? { url: b.image_url, path: b.image_path } : null);
  const bad = !f.title.trim() && !image;
  const badDates = f.starts_at && f.ends_at && new Date(f.ends_at) <= new Date(f.starts_at);

  const save = async () => {
    const payload = {
      title: f.title.trim(),
      subtitle: f.subtitle.trim(),
      button_label: f.button_label.trim() || null,
      button_url: f.button_url.trim() || null,
      placement: f.placement,
      is_active: f.is_active,
      starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : null,
      ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : null,
      image_url: image?.url ?? null,
      image_path: image?.path ?? null,
    };
    const sb = supabaseBrowser();
    const ok = await run("save", async () => {
      const r = b ? await sb.from("banners").update(payload).eq("id", b.id) : await sb.from("banners").insert({ ...payload, sort_order: count + 1 });
      if (!r.error && b?.image_path && b.image_url !== image?.url) await removeImages([b.image_path]);
      return r;
    }, { success: b ? "تم حفظ البانر" : "تمت إضافة البانر" });
    if (ok) onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={b ? "تعديل البانر" : "بانر جديد"}
      className="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button onClick={save} loading={busy === "save"} disabled={bad || Boolean(badDates)}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="الصورة" hint="يفضل صورة عريضة 1600×600 أو أكبر">
          <ImageField value={image} onChange={setImage} folder="banners" aspect="aspect-[8/3]" />
        </Field>
        <Field label="العنوان" htmlFor="b-title">
          <Input id="b-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </Field>
        <Field label="الوصف" htmlFor="b-sub">
          <Textarea id="b-sub" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} rows={2} className="min-h-0" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نص الزر" htmlFor="b-btn">
            <Input id="b-btn" value={f.button_label} onChange={(e) => setF({ ...f, button_label: e.target.value })} placeholder="تسوّق الآن" />
          </Field>
          <Field label="رابط الزر" htmlFor="b-url">
            <Input id="b-url" value={f.button_url} onChange={(e) => setF({ ...f, button_url: e.target.value })} dir="ltr" className="text-right" placeholder="/products?sale=1" />
          </Field>
        </div>
        <Field label="مكان الظهور">
          <Select value={f.placement} onChange={(e) => setF({ ...f, placement: e.target.value as Banner["placement"] })}>
            {Object.entries(PLACEMENTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="يبدأ في (اختياري)" htmlFor="b-start">
            <Input id="b-start" type="datetime-local" value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} dir="ltr" />
          </Field>
          <Field label="ينتهي في (اختياري)" error={badDates ? "تاريخ الانتهاء يجب أن يكون بعد البداية" : null} htmlFor="b-end">
            <Input id="b-end" type="datetime-local" value={f.ends_at} onChange={(e) => setF({ ...f, ends_at: e.target.value })} dir="ltr" />
          </Field>
        </div>
        <Switch checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} label="مفعّل" />
        {bad && <p className="text-xs text-zinc-500">أضف صورة أو عنواناً على الأقل.</p>}
      </div>
    </Dialog>
  );
}
