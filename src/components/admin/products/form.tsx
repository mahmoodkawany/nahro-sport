"use client";
import { ArrowRight, ExternalLink, Plus, Save, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Card } from "@/components/ui/misc";
import { arabicError } from "@/lib/errors";
import { discountPercent, formatPrice } from "@/lib/format";
import { isValidSlug, slugify } from "@/lib/slug";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Brand, Category, Color, Product } from "@/lib/types";
import { removeProductImagesIfUnused } from "@/lib/upload";
import { type GalleryImage, ProductImagesField } from "../image-field";

const SIZE_PRESETS = [
  { label: "ملابس", sizes: ["S", "M", "L", "XL", "XXL"] },
  { label: "أحذية", sizes: ["39", "40", "41", "42", "43", "44", "45"] },
  { label: "مقاس واحد", sizes: ["مقاس موحد"] },
];
const COLOR_PRESETS: Color[] = [
  { name: "أسود", hex: "#111111" },
  { name: "أبيض", hex: "#FFFFFF" },
  { name: "رمادي", hex: "#8A8A8E" },
  { name: "أحمر", hex: "#D7141A" },
  { name: "أزرق", hex: "#1E4FD8" },
  { name: "كحلي", hex: "#1B2A4A" },
  { name: "أخضر", hex: "#1E9E4A" },
  { name: "أصفر", hex: "#F5C400" },
  { name: "برتقالي", hex: "#F06A12" },
  { name: "وردي", hex: "#E85A9B" },
  { name: "بني", hex: "#6B4226" },
  { name: "بيج", hex: "#D8C3A5" },
];

type Initial = Partial<Product> & { images?: { url: string; path: string | null }[] };

export function ProductForm({ initial, categories, brands, currency }: { initial?: Initial; categories: Category[]; brands: Brand[]; currency: string }) {
  const router = useRouter();
  const isNew = !initial?.id;
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [brandId, setBrandId] = useState(initial?.brand_id ?? "");
  const [price, setPrice] = useState(initial?.price?.toString() ?? "");
  const [salePrice, setSalePrice] = useState(initial?.sale_price?.toString() ?? "");
  const [saleEnds, setSaleEnds] = useState(initial?.sale_ends_at ? toLocalInput(initial.sale_ends_at) : "");
  const [stock, setStock] = useState(initial?.stock?.toString() ?? "0");
  const [sku, setSku] = useState(initial?.sku ?? "");
  const [sizes, setSizes] = useState<string[]>(initial?.sizes ?? []);
  const [sizeInput, setSizeInput] = useState("");
  const [colors, setColors] = useState<Color[]>(initial?.colors ?? []);
  const [colorName, setColorName] = useState("");
  const [colorHex, setColorHex] = useState("#111111");
  const [active, setActive] = useState(initial?.is_active ?? true);
  const [featured, setFeatured] = useState(initial?.is_featured ?? false);
  const [bestseller, setBestseller] = useState(initial?.is_bestseller ?? false);
  const [images, setImages] = useState<GalleryImage[]>(
    (initial?.images ?? []).map((i, k) => ({ url: i.url, path: i.path ?? "", key: i.path || `${i.url}#${k}` })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const effectiveSlug = slugTouched ? slug : slugify(name);
  const priceN = Number.parseInt(price.replace(/[^\d]/g, ""), 10);
  const saleN = Number.parseInt(salePrice.replace(/[^\d]/g, ""), 10);
  const off = Number.isFinite(priceN) && Number.isFinite(saleN) ? discountPercent(priceN, saleN) : 0;

  const addSize = (raw: string) => {
    const parts = raw
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setSizes((list) => [...list, ...parts.filter((p) => !list.includes(p))]);
    setSizeInput("");
  };
  const addColor = (c: Color) => {
    if (!c.name.trim()) return;
    setColors((list) => (list.some((x) => x.name === c.name.trim()) ? list : [...list, { name: c.name.trim(), hex: c.hex }]));
    setColorName("");
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "اكتب اسم المنتج.";
    if (!effectiveSlug || !isValidSlug(effectiveSlug)) e.slug = "الرابط يجب أن يحتوي حروفاً وأرقاماً وشرطات فقط.";
    if (!Number.isFinite(priceN) || priceN < 0) e.price = "اكتب السعر.";
    if (salePrice.trim() && (!Number.isFinite(saleN) || saleN >= priceN)) e.sale = "سعر الخصم يجب أن يكون أقل من السعر الأصلي.";
    const st = Number.parseInt(stock, 10);
    if (!Number.isFinite(st) || st < 0) e.stock = "اكتب الكمية (0 أو أكثر).";
    setErrors(e);
    if (Object.keys(e).length) toast.error("راجع الحقول المظللة باللون الأحمر.");
    return !Object.keys(e).length;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    const sb = supabaseBrowser();
    const { data, error } = await sb.rpc("save_product", {
      p: {
        id: initial?.id ?? null,
        name: name.trim(),
        slug: effectiveSlug,
        description: description.trim(),
        category_id: categoryId || null,
        brand_id: brandId || null,
        price: priceN,
        sale_price: salePrice.trim() ? saleN : null,
        sale_ends_at: salePrice.trim() && saleEnds ? new Date(saleEnds).toISOString() : null,
        stock: Number.parseInt(stock, 10),
        sku: sku.trim() || null,
        sizes,
        colors,
        is_active: active,
        is_featured: featured,
        is_bestseller: bestseller,
        images: images.map((i) => ({ url: i.url, path: i.path || null })),
      },
    });
    if (error) {
      setSaving(false);
      toast.error(arabicError(error, "تعذّر حفظ المنتج."));
      return;
    }
    // clean up pictures that were removed or replaced
    const kept = new Set(images.map((i) => i.url));
    await removeProductImagesIfUnused((initial?.images ?? []).filter((i) => !kept.has(i.url)));
    toast.success(isNew ? "تمت إضافة المنتج" : "تم حفظ التغييرات");
    setSaving(false);
    if (isNew) router.replace(`/admin/products/${data}`);
    router.refresh();
  };

  const preview = useMemo(() => (initial?.id && initial.is_active ? `/products/${encodeURIComponent(initial.slug ?? "")}` : null), [initial]);

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/products" className="grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-mist" aria-label="العودة للمنتجات">
            <ArrowRight className="size-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black">{isNew ? "منتج جديد" : "تعديل المنتج"}</h1>
            {!isNew && <p className="text-sm text-zinc-500">{initial?.name}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          {preview && (
            <Button asChild variant="outline">
              <Link href={preview} target="_blank">
                <ExternalLink /> عرض
              </Link>
            </Button>
          )}
          <Button onClick={save} loading={saving}>
            {!saving && <Save />} حفظ
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card className="space-y-4 p-5">
            <Field label="اسم المنتج" error={errors.name} htmlFor="p-name">
              <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
            </Field>
            <Field label="رابط المنتج" error={errors.slug} hint={`/products/${effectiveSlug || "…"}`} htmlFor="p-slug">
              <Input
                id="p-slug"
                value={effectiveSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value) || e.target.value);
                }}
                dir="auto"
                aria-invalid={!!errors.slug}
              />
            </Field>
            <Field label="الوصف" htmlFor="p-desc" hint="اترك سطراً فارغاً بين الفقرات">
              <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} />
            </Field>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 font-extrabold">الصور</h2>
            <p className="mb-4 text-sm text-zinc-500">من صورة واحدة حتى 3 صور. الصورة الأولى هي الرئيسية.</p>
            <ProductImagesField value={images} onChange={setImages} />
          </Card>

          <Card className="space-y-5 p-5">
            <h2 className="font-extrabold">المقاسات والألوان</h2>
            <div>
              <p className="mb-2 text-[13px] font-bold">المقاسات</p>
              <div className="mb-2 flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <span key={s} className="flex h-9 items-center gap-1 rounded-xl bg-ink pr-3 pl-1.5 text-sm font-bold text-white">
                    {s}
                    <button onClick={() => setSizes((l) => l.filter((x) => x !== s))} className="grid size-6 place-items-center rounded-lg hover:bg-white/20" aria-label={`حذف ${s}`}>
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
                {!sizes.length && <span className="text-sm text-zinc-400">بدون مقاسات</span>}
              </div>
              <div className="flex gap-2">
                <Input
                  value={sizeInput}
                  onChange={(e) => setSizeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSize(sizeInput);
                    }
                  }}
                  placeholder="مثال: M أو 42 (افصل بفاصلة لإضافة عدة مقاسات)"
                />
                <Button variant="outline" onClick={() => addSize(sizeInput)} disabled={!sizeInput.trim()}>
                  <Plus /> إضافة
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map((p) => (
                  <button key={p.label} onClick={() => addSize(p.sizes.join(","))} className="rounded-lg bg-mist px-2.5 py-1 text-xs font-bold hover:bg-zinc-200">
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-bold">الألوان</p>
              <div className="mb-2 flex flex-wrap gap-2">
                {colors.map((c) => (
                  <span key={c.name} className="flex h-9 items-center gap-2 rounded-xl border border-line pr-2 pl-1.5 text-sm font-bold">
                    <span className="size-5 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />
                    {c.name}
                    <button onClick={() => setColors((l) => l.filter((x) => x.name !== c.name))} className="grid size-6 place-items-center rounded-lg hover:bg-mist" aria-label={`حذف ${c.name}`}>
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
                {!colors.length && <span className="text-sm text-zinc-400">بدون ألوان</span>}
              </div>
              <div className="flex gap-2">
                <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border border-line bg-white p-1" aria-label="اختيار اللون" />
                <Input
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addColor({ name: colorName, hex: colorHex });
                    }
                  }}
                  placeholder="اسم اللون"
                />
                <Button variant="outline" onClick={() => addColor({ name: colorName, hex: colorHex })} disabled={!colorName.trim()}>
                  <Plus /> إضافة
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_PRESETS.map((c) => (
                  <button key={c.name} onClick={() => addColor(c)} className="flex items-center gap-1.5 rounded-lg bg-mist px-2 py-1 text-xs font-bold hover:bg-zinc-200">
                    <span className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <h2 className="font-extrabold">الحالة</h2>
            <Switch checked={active} onChange={setActive} label="منشور في الموقع" description="عند الإيقاف يختفي المنتج عن الزوار" />
            <Switch checked={featured} onChange={setFeatured} label="منتج مميز" description="يظهر في قسم المنتجات المميزة" />
            <Switch checked={bestseller} onChange={setBestseller} label="الأكثر مبيعاً" description="يحصل على شارة «الأكثر مبيعاً»" />
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-extrabold">السعر والمخزون</h2>
            <Field label={`السعر (${currency})`} error={errors.price} htmlFor="p-price">
              <Input id="p-price" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" dir="ltr" className="num text-right" aria-invalid={!!errors.price} />
            </Field>
            <Field
              label={`سعر الخصم (${currency}) — اختياري`}
              error={errors.sale}
              hint={off > 0 ? `خصم ${off}% · يوفر ${formatPrice(priceN - saleN, currency)}` : "اتركه فارغاً إذا لا يوجد خصم"}
              htmlFor="p-sale"
            >
              <Input id="p-sale" value={salePrice} onChange={(e) => setSalePrice(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" dir="ltr" className="num text-right" aria-invalid={!!errors.sale} />
            </Field>
            {salePrice.trim() && (
              <Field label="ينتهي الخصم في (اختياري)" htmlFor="p-ends">
                <Input id="p-ends" type="datetime-local" value={saveEndsSafe(saleEnds)} onChange={(e) => setSaleEnds(e.target.value)} dir="ltr" />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="الكمية" error={errors.stock} htmlFor="p-stock">
                <Input id="p-stock" value={stock} onChange={(e) => setStock(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" dir="ltr" className="num text-right" aria-invalid={!!errors.stock} />
              </Field>
              <Field label="رمز المنتج SKU" htmlFor="p-sku">
                <Input id="p-sku" value={sku} onChange={(e) => setSku(e.target.value)} dir="ltr" className="text-right" />
              </Field>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-extrabold">التصنيف</h2>
            <Field label="القسم" htmlFor="p-cat">
              <Select id="p-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">بدون قسم</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {!c.is_active ? " (مخفي)" : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="العلامة التجارية" htmlFor="p-brand" hint={!brands.length ? "أضف العلامات التجارية من صفحة «العلامات التجارية»" : undefined}>
              <Select id="p-brand" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                <option value="">بدون علامة</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 p-3 backdrop-blur lg:hidden">
        <Button onClick={save} loading={saving} className="w-full" size="lg">
          {!saving && <Save />} حفظ المنتج
        </Button>
      </div>
    </div>
  );
}

/** ISO time → value for <input type="datetime-local"> in the viewer's time zone */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const saveEndsSafe = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? v.slice(0, 16) : "");
