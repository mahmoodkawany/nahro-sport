"use client";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ICONS } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import type * as S from "@/lib/sections";
import { PRODUCT_SOURCES } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { ImageField, type ImageValue } from "./image-field";
import { SortableList } from "./sortable";

type Data = Record<string, unknown>;
type Props<T> = { data: T; set: (patch: Partial<T>) => void };

const t = (v: unknown) => (typeof v === "string" ? v : "");

function Text<T extends Data>({ data, set, name, label, hint, area, rows }: Props<T> & { name: keyof T & string; label: string; hint?: string; area?: boolean; rows?: number }) {
  const id = `f-${name}`;
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      {area ? (
        <Textarea id={id} value={t(data[name])} onChange={(e) => set({ [name]: e.target.value } as Partial<T>)} rows={rows ?? 5} />
      ) : (
        <Input id={id} value={t(data[name])} onChange={(e) => set({ [name]: e.target.value } as Partial<T>)} />
      )}
    </Field>
  );
}

function LinkPair<T extends Data>({ data, set, label, url, title }: Props<T> & { label: keyof T & string; url: keyof T & string; title: string }) {
  return (
    <div className="grid gap-3 rounded-xl bg-mist/60 p-3 sm:grid-cols-2">
      <Field label={`${title} — النص`} htmlFor={`f-${label}`}>
        <Input id={`f-${label}`} value={t(data[label])} onChange={(e) => set({ [label]: e.target.value } as Partial<T>)} />
      </Field>
      <Field label={`${title} — الرابط`} hint="مثال: /products أو رابط كامل" htmlFor={`f-${url}`}>
        <Input id={`f-${url}`} value={t(data[url])} onChange={(e) => set({ [url]: e.target.value } as Partial<T>)} dir="ltr" className="text-right" placeholder="/products" />
      </Field>
    </div>
  );
}

function Img<T extends Data>({ data, set, url = "image_url" as keyof T & string, path = "image_path" as keyof T & string, label, aspect }: Props<T> & { url?: keyof T & string; path?: keyof T & string; label: string; aspect?: string }) {
  const value: ImageValue = t(data[url]) ? { url: t(data[url]), path: t(data[path]) || null } : null;
  return (
    <Field label={label}>
      <ImageField value={value} onChange={(v) => set({ [url]: v?.url ?? null, [path]: v?.path ?? null } as Partial<T>)} folder="pages" aspect={aspect} />
    </Field>
  );
}

/** an editable, sortable list of sub-items (cards, features, gallery images) */
function Items<I extends Data>({
  items,
  onChange,
  make,
  render,
  titleOf,
  addLabel,
  max = 12,
}: {
  items: I[];
  onChange: (v: I[]) => void;
  make: () => I;
  render: (item: I, set: (p: Partial<I>) => void) => React.ReactNode;
  titleOf: (item: I, i: number) => string;
  addLabel: string;
  max?: number;
}) {
  const [open, setOpen] = useState<number | null>(items.length ? null : -1);
  const keyed = items.map((it, i) => ({ it, key: String((it as { _k?: string })._k ?? i) }));
  return (
    <div className="space-y-2">
      <SortableList
        items={keyed}
        getId={(x) => x.key}
        onReorder={(next) => onChange(next.map((x) => x.it))}
        className="space-y-2"
        render={({ it }, handle, i) => (
          <div className="rounded-xl border border-line bg-white">
            <div className="flex items-center gap-2 p-2">
              {handle}
              <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex flex-1 items-center justify-between gap-2 text-right text-sm font-bold">
                <span className="truncate">{titleOf(it, i)}</span>
                <ChevronDown className={cn("size-4 shrink-0 transition", open === i && "rotate-180")} />
              </button>
              <button type="button" onClick={() => onChange(items.filter((_, k) => k !== i))} className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50" aria-label="حذف">
                <Trash2 className="size-4" />
              </button>
            </div>
            {open === i && <div className="space-y-3 border-t border-line p-3">{render(it, (p) => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x))))}</div>}
          </div>
        )}
      />
      {items.length < max && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            onChange([...items, { ...make(), _k: crypto.randomUUID() }]);
            setOpen(items.length);
          }}
        >
          <Plus /> {addLabel}
        </Button>
      )}
    </div>
  );
}

export function SectionFields({
  type,
  data,
  onChange,
  categories,
}: {
  type: string;
  data: Data;
  onChange: (d: Data) => void;
  categories: { id: string; name: string }[];
}) {
  const set = (patch: Data) => onChange({ ...data, ...patch });
  switch (type) {
    case "hero": {
      const d = data as S.HeroData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="eyebrow" label="نص صغير فوق العنوان (اختياري)" />
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="subtitle" label="الوصف" area rows={3} />
          <LinkPair data={d} set={set} label="primary_label" url="primary_url" title="الزر الرئيسي" />
          <LinkPair data={d} set={set} label="secondary_label" url="secondary_url" title="الزر الثانوي" />
          <Img data={d} set={set} label="صورة الخلفية (اختياري — بدونها يظهر تصميم الهوية)" />
          {d.image_url && (
            <Field label={`تعتيم الصورة: ${d.overlay ?? 55}%`}>
              <input type="range" min={0} max={90} value={d.overlay ?? 55} onChange={(e) => set({ overlay: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
            </Field>
          )}
          <Switch checked={Boolean(d.compact)} onChange={(v) => set({ compact: v })} label="نسخة مختصرة" description="ارتفاع أقل ونص في المنتصف — مناسبة للصفحات الداخلية" />
        </div>
      );
    }
    case "image_text": {
      const d = data as S.ImageTextData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="body" label="النص" area hint="اترك سطراً فارغاً بين الفقرات" />
          <Img data={d} set={set} label="الصورة" aspect="aspect-[4/3]" />
          <Field label="مكان الصورة">
            <Select value={d.image_side ?? "start"} onChange={(e) => set({ image_side: e.target.value })}>
              <option value="start">يمين النص</option>
              <option value="end">يسار النص</option>
            </Select>
          </Field>
          <LinkPair data={d} set={set} label="button_label" url="button_url" title="الزر (اختياري)" />
        </div>
      );
    }
    case "text": {
      const d = data as S.TextData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="body" label="النص" area rows={8} hint="اترك سطراً فارغاً بين الفقرات" />
          <Field label="المحاذاة">
            <Select value={d.align ?? "start"} onChange={(e) => set({ align: e.target.value })}>
              <option value="start">لليمين</option>
              <option value="center">في المنتصف</option>
            </Select>
          </Field>
        </div>
      );
    }
    case "gallery": {
      const d = data as S.GalleryData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان (اختياري)" />
          <Field label="عدد الأعمدة">
            <Select value={String(d.columns ?? 3)} onChange={(e) => set({ columns: Number(e.target.value) })}>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </Select>
          </Field>
          <Items
            items={(d.images ?? []) as Data[]}
            onChange={(v) => set({ images: v })}
            make={() => ({ url: "", path: null, caption: "" })}
            titleOf={(it, i) => t(it.caption) || (it.url ? `صورة ${i + 1}` : "صورة جديدة")}
            addLabel="إضافة صورة"
            max={24}
            render={(it, s) => (
              <>
                <ImageField value={t(it.url) ? { url: t(it.url), path: t(it.path) || null } : null} onChange={(v) => s({ url: v?.url ?? "", path: v?.path ?? null })} folder="pages" aspect="aspect-square" />
                <Input value={t(it.caption)} onChange={(e) => s({ caption: e.target.value })} placeholder="تعليق (اختياري)" />
              </>
            )}
          />
        </div>
      );
    }
    case "banner": {
      const d = data as S.BannerData;
      return (
        <div className="space-y-3">
          <Field label="المحتوى">
            <Select value={d.mode ?? "managed"} onChange={(e) => set({ mode: e.target.value })}>
              <option value="managed">بنرات الموقع (من صفحة «البنرات»)</option>
              <option value="inline">بانر خاص بهذا القسم</option>
            </Select>
          </Field>
          {d.mode === "inline" ? (
            <>
              <Text data={d} set={set} name="title" label="العنوان" />
              <Text data={d} set={set} name="subtitle" label="الوصف" area rows={2} />
              <Img data={d} set={set} label="الصورة (اختياري)" />
              <LinkPair data={d} set={set} label="button_label" url="button_url" title="الزر" />
            </>
          ) : (
            <p className="rounded-xl bg-mist p-3 text-xs leading-6 text-zinc-600">يعرض البنرات الفعّالة المخصصة للصفحة الرئيسية. إذا لم يوجد بانر فعّال لا يظهر هذا القسم.</p>
          )}
        </div>
      );
    }
    case "cards": {
      const d = data as S.CardsData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="subtitle" label="الوصف" />
          <Items
            items={(d.items ?? []) as Data[]}
            onChange={(v) => set({ items: v })}
            make={() => ({ title: "", text: "", image_url: null, image_path: null, url: "" })}
            titleOf={(it, i) => t(it.title) || `بطاقة ${i + 1}`}
            addLabel="إضافة بطاقة"
            render={(it, s) => (
              <>
                <Input value={t(it.title)} onChange={(e) => s({ title: e.target.value })} placeholder="العنوان" />
                <Textarea value={t(it.text)} onChange={(e) => s({ text: e.target.value })} placeholder="الوصف" rows={2} className="min-h-0" />
                <Input value={t(it.url)} onChange={(e) => s({ url: e.target.value })} placeholder="الرابط (اختياري) مثال: /products" dir="ltr" className="text-right" />
                <ImageField value={t(it.image_url) ? { url: t(it.image_url), path: t(it.image_path) || null } : null} onChange={(v) => s({ image_url: v?.url ?? null, image_path: v?.path ?? null })} folder="pages" />
              </>
            )}
          />
        </div>
      );
    }
    case "features": {
      const d = data as S.FeaturesData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="subtitle" label="الوصف" />
          <Items
            items={(d.items ?? []) as Data[]}
            onChange={(v) => set({ items: v })}
            make={() => ({ icon: "sparkles", title: "", text: "" })}
            titleOf={(it, i) => t(it.title) || `ميزة ${i + 1}`}
            addLabel="إضافة ميزة"
            max={10}
            render={(it, s) => (
              <>
                <Input value={t(it.title)} onChange={(e) => s({ title: e.target.value })} placeholder="العنوان" />
                <Textarea value={t(it.text)} onChange={(e) => s({ text: e.target.value })} placeholder="وصف قصير" rows={2} className="min-h-0" />
                <div className="grid grid-cols-8 gap-1">
                  {Object.entries(ICONS).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      title={v.label}
                      aria-label={v.label}
                      onClick={() => s({ icon: k })}
                      className={cn("grid aspect-square place-items-center rounded-lg", it.icon === k ? "bg-ink text-white" : "hover:bg-mist")}
                    >
                      <v.icon className="size-4" />
                    </button>
                  ))}
                </div>
              </>
            )}
          />
        </div>
      );
    }
    case "products": {
      const d = data as S.ProductsData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="subtitle" label="الوصف" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="المنتجات المعروضة">
              <Select value={d.source ?? "featured"} onChange={(e) => set({ source: e.target.value })}>
                {PRODUCT_SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="عدد المنتجات">
              <Select value={String(d.limit ?? 8)} onChange={(e) => set({ limit: Number(e.target.value) })}>
                {[4, 8, 12, 16].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {d.source === "category" && (
            <Field label="القسم">
              <Select value={d.category_id ?? ""} onChange={(e) => set({ category_id: e.target.value || null })}>
                <option value="">اختر القسم</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <LinkPair data={d} set={set} label="link_label" url="link_url" title="رابط «عرض الكل»" />
          <p className="text-xs text-zinc-500">إذا لم توجد منتجات مطابقة لا يظهر هذا القسم للزوار.</p>
        </div>
      );
    }
    case "categories": {
      const d = data as S.CategoriesData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="subtitle" label="الوصف" />
          <Field label="عدد الأقسام المعروضة">
            <Select value={String(d.limit ?? 8)} onChange={(e) => set({ limit: Number(e.target.value) })}>
              {[4, 6, 8, 12].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      );
    }
    case "contact": {
      const d = data as S.ContactData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="عنوان النموذج" />
          <Text data={d} set={set} name="subtitle" label="وصف النموذج" />
          <Switch checked={d.show_form !== false} onChange={(v) => set({ show_form: v })} label="إظهار نموذج المراسلة" description="الرسائل تصل إلى صفحة «الرسائل»" />
          <Switch checked={d.show_map !== false} onChange={(v) => set({ show_map: v })} label="إظهار الخريطة" description="تُضبط الخريطة من «إعدادات الموقع»" />
          <p className="rounded-xl bg-mist p-3 text-xs leading-6 text-zinc-600">الهاتف وواتساب والعنوان والبريد والحسابات الاجتماعية تُؤخذ من «إعدادات الموقع».</p>
        </div>
      );
    }
    case "cta": {
      const d = data as S.CtaData;
      return (
        <div className="space-y-3">
          <Text data={d} set={set} name="title" label="العنوان" />
          <Text data={d} set={set} name="text" label="النص" area rows={2} />
          <LinkPair data={d} set={set} label="button_label" url="button_url" title="الزر" />
        </div>
      );
    }
    default:
      return <p className="text-sm text-zinc-500">نوع غير معروف.</p>;
  }
}

/** short line shown in the collapsed section row */
export function sectionSummary(type: string, data: Data): string {
  const title = t(data.title);
  if (type === "banner" && data.mode !== "inline") return "يعرض بنرات الموقع";
  if (type === "products") return `${title || "منتجات"} · ${PRODUCT_SOURCES.find((s) => s.id === data.source)?.label ?? ""}`;
  return title || "بدون عنوان";
}
