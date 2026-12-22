"use client";
import { RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { SOCIAL_LABELS } from "@/components/store/social-icons";
import { safeMapEmbed } from "@/components/store/sections/common";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import { Card } from "@/components/ui/misc";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SOCIAL_KEYS, type Settings, type SocialKey } from "@/lib/types";
import { removeImages } from "@/lib/upload";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { whatsappNumber } from "@/lib/whatsapp";
import { ImageField } from "./image-field";

const ACCENTS = [
  { hex: "#E10600", label: "أحمر الهوية" },
  { hex: "#B00507", label: "أحمر داكن" },
  { hex: "#2FD158", label: "أخضر رياضي" },
  { hex: "#00C2FF", label: "أزرق" },
  { hex: "#FF6B00", label: "برتقالي" },
  { hex: "#111111", label: "أسود" },
];

type Paths = { logo_path?: string | null; logo_white_path?: string | null; og_path?: string | null };

export function SettingsForm({ settings, mode }: { settings: Settings; mode: "general" | "footer" }) {
  const { run, busy } = useAction();
  const [s, setS] = useState<Settings>(settings);
  const [paths, setPaths] = useState<Paths>({});
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setS(settings);
    setDirty(false);
  }, [settings]);

  const set = (patch: Partial<Settings>) => {
    setS((x) => ({ ...x, ...patch }));
    setDirty(true);
  };
  const social = (k: SocialKey, v: string) => set({ socials: { ...s.socials, [k]: v } });
  const num = (v: string) => {
    const n = Number.parseInt(v.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(n) ? n : null;
  };

  const waOk = !s.whatsapp || whatsappNumber(s.whatsapp);
  const mapOk = !s.map_embed_url || safeMapEmbed(s.map_embed_url);
  const badSocial = SOCIAL_KEYS.filter((k) => s.socials[k] && !/^https?:\/\/\S+$/.test(s.socials[k]!.trim()));

  const save = () =>
    run("save", async () => {
      const socials = Object.fromEntries(Object.entries(s.socials).map(([k, v]) => [k, (v ?? "").trim()]).filter(([, v]) => v));
      const common = { socials, footer_about: s.footer_about.trim(), copyright: s.copyright.trim(), footer_show_categories: s.footer_show_categories };
      const payload =
        mode === "footer"
          ? common
          : {
              ...common,
              store_name: s.store_name.trim() || "نهرو سبورت",
              tagline: s.tagline.trim(),
              logo_url: s.logo_url || "/brand/logo.svg",
              logo_white_url: s.logo_white_url || "/brand/logo-white.svg",
              phone: s.phone?.trim() || null,
              whatsapp: s.whatsapp?.trim() || null,
              email: s.email?.trim() || null,
              address: s.address?.trim() || null,
              map_url: s.map_url?.trim() || null,
              map_embed_url: s.map_embed_url ? safeMapEmbed(s.map_embed_url) : null,
              currency_label: s.currency_label.trim() || "د.ع",
              accent_color: s.accent_color,
              delivery_fee: s.delivery_fee ?? 0,
              free_delivery_over: s.free_delivery_over,
              orders_enabled: s.orders_enabled,
              seo_title: s.seo_title?.trim() || null,
              seo_description: s.seo_description?.trim() || null,
              seo_keywords: s.seo_keywords?.trim() || null,
              og_image_url: s.og_image_url || null,
              updated_at: new Date().toISOString(),
            };
      const r = await supabaseBrowser().from("site_settings").update(payload).eq("id", 1);
      if (!r.error) {
        // replaced uploads are no longer needed
        const old = [settings.logo_url, settings.logo_white_url, settings.og_image_url].filter((u) => u && ![s.logo_url, s.logo_white_url, s.og_image_url].includes(u));
        await removeImages(old.map((u) => u!.split("/storage/v1/object/public/media/")[1]).filter(Boolean));
        setPaths({});
      }
      return r;
    }, { success: "تم حفظ الإعدادات" }).then((ok) => ok && setDirty(false));

  const canSave = dirty && waOk && mapOk && !badSocial.length;

  const footerBlock = (
    <Card className="space-y-4 p-5">
      <h2 className="font-extrabold">محتوى الفوتر</h2>
      <Field label="نبذة عن المتجر" htmlFor="st-about">
        <Textarea id="st-about" value={s.footer_about} onChange={(e) => set({ footer_about: e.target.value })} rows={3} />
      </Field>
      <Field label="نص حقوق النشر" hint="تُضاف السنة تلقائياً" htmlFor="st-copy">
        <Input id="st-copy" value={s.copyright} onChange={(e) => set({ copyright: e.target.value })} placeholder={`${s.store_name}. جميع الحقوق محفوظة.`} />
      </Field>
      <Switch checked={s.footer_show_categories} onChange={(v) => set({ footer_show_categories: v })} label="إظهار الأقسام في الفوتر" />
    </Card>
  );

  const socialBlock = (
    <Card className="space-y-4 p-5">
      <h2 className="font-extrabold">حسابات التواصل الاجتماعي</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {SOCIAL_KEYS.map((k) => (
          <Field key={k} label={SOCIAL_LABELS[k]} error={badSocial.includes(k) ? "اكتب الرابط كاملاً يبدأ بـ https://" : null} htmlFor={`so-${k}`}>
            <Input id={`so-${k}`} value={s.socials[k] ?? ""} onChange={(e) => social(k, e.target.value)} placeholder="https://" dir="ltr" className="text-right" />
          </Field>
        ))}
      </div>
    </Card>
  );

  const bar = (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-white/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-zinc-500">{dirty ? "لديك تغييرات غير محفوظة" : "كل التغييرات محفوظة"}</span>
        <Button onClick={save} loading={busy === "save"} disabled={!canSave}>
          {busy !== "save" && <Save />} حفظ الإعدادات
        </Button>
      </div>
    </div>
  );

  if (mode === "footer")
    return (
      <div className="space-y-5">
        {footerBlock}
        {socialBlock}
        {bar}
      </div>
    );

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">هوية المتجر</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="اسم المتجر" htmlFor="st-name">
            <Input id="st-name" value={s.store_name} onChange={(e) => set({ store_name: e.target.value })} />
          </Field>
          <Field label="الشعار النصي" htmlFor="st-tag">
            <Input id="st-tag" value={s.tagline} onChange={(e) => set({ tagline: e.target.value })} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الشعار (للخلفيات الفاتحة)">
            <ImageField value={s.logo_url ? { url: s.logo_url, path: paths.logo_path } : null} onChange={(v) => { set({ logo_url: v?.url ?? "/brand/logo.svg" }); setPaths((p) => ({ ...p, logo_path: v?.path })); }} folder="brand" aspect="aspect-[3/2]" contain />
            {s.logo_url !== "/brand/logo.svg" && (
              <button onClick={() => set({ logo_url: "/brand/logo.svg" })} className="mt-2 flex items-center gap-1 text-xs font-bold text-accent">
                <RotateCcw className="size-3.5" /> استعادة الشعار الأصلي
              </button>
            )}
          </Field>
          <Field label="الشعار الأبيض (للخلفيات الداكنة)">
            <div className="rounded-2xl bg-ink">
              <ImageField value={s.logo_white_url ? { url: s.logo_white_url, path: paths.logo_white_path } : null} onChange={(v) => { set({ logo_white_url: v?.url ?? "/brand/logo-white.svg" }); setPaths((p) => ({ ...p, logo_white_path: v?.path })); }} folder="brand" aspect="aspect-[3/2]" contain />
            </div>
            {s.logo_white_url !== "/brand/logo-white.svg" && (
              <button onClick={() => set({ logo_white_url: "/brand/logo-white.svg" })} className="mt-2 flex items-center gap-1 text-xs font-bold text-accent">
                <RotateCcw className="size-3.5" /> استعادة الشعار الأصلي
              </button>
            )}
          </Field>
        </div>
        <Field label="اللون الرئيسي للموقع" hint="يُستخدم في الأزرار والشارات والتدرجات">
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.hex}
                onClick={() => set({ accent_color: a.hex })}
                title={a.label}
                aria-label={a.label}
                className={cn("size-10 rounded-xl ring-offset-2 transition", s.accent_color.toLowerCase() === a.hex.toLowerCase() ? "ring-2 ring-ink" : "hover:scale-105")}
                style={{ background: a.hex }}
              />
            ))}
            <label className="flex h-10 items-center gap-2 rounded-xl border border-line px-2 text-sm">
              <input type="color" value={s.accent_color} onChange={(e) => set({ accent_color: e.target.value.toUpperCase() })} className="size-7 cursor-pointer rounded-md border-0 bg-transparent p-0" aria-label="لون مخصص" />
              <span className="num">{s.accent_color}</span>
            </label>
          </div>
        </Field>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">معلومات التواصل</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="رقم الهاتف" htmlFor="st-phone">
            <Input id="st-phone" value={s.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} dir="ltr" className="text-right" placeholder="0770 000 0000" />
          </Field>
          <Field label="رقم واتساب" error={waOk ? null : "رقم واتساب غير صحيح"} hint="يُستخدم لأزرار «اطلب عبر واتساب»" htmlFor="st-wa">
            <Input id="st-wa" value={s.whatsapp ?? ""} onChange={(e) => set({ whatsapp: e.target.value })} dir="ltr" className="text-right" placeholder="0770 000 0000" />
          </Field>
          <Field label="البريد الإلكتروني" htmlFor="st-email">
            <Input id="st-email" value={s.email ?? ""} onChange={(e) => set({ email: e.target.value })} dir="ltr" className="text-right" />
          </Field>
          <Field label="العنوان" htmlFor="st-addr">
            <Input id="st-addr" value={s.address ?? ""} onChange={(e) => set({ address: e.target.value })} />
          </Field>
          <Field label="رابط الموقع على الخريطة" hint="رابط مشاركة Google Maps" htmlFor="st-mapurl">
            <Input id="st-mapurl" value={s.map_url ?? ""} onChange={(e) => set({ map_url: e.target.value })} dir="ltr" className="text-right" placeholder="https://maps.app.goo.gl/…" />
          </Field>
          <Field
            label="الخريطة المضمّنة"
            error={mapOk ? null : "الصق رابط التضمين من Google Maps (مشاركة ← تضمين خريطة)"}
            hint="الصق كود iframe أو رابط src من Google Maps"
            htmlFor="st-map"
          >
            <Input id="st-map" value={s.map_embed_url ?? ""} onChange={(e) => set({ map_embed_url: e.target.value })} dir="ltr" className="text-right" placeholder="https://www.google.com/maps/embed?pb=…" />
          </Field>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">الطلبات والتوصيل</h2>
        <Switch checked={s.orders_enabled} onChange={(v) => set({ orders_enabled: v })} label="استقبال الطلبات من الموقع" description="عند الإيقاف يبقى الطلب عبر واتساب متاحاً" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="رمز العملة" htmlFor="st-cur">
            <Input id="st-cur" value={s.currency_label} onChange={(e) => set({ currency_label: e.target.value })} />
          </Field>
          <Field label={`أجور التوصيل (${s.currency_label})`} hint="0 = مجاني" htmlFor="st-fee">
            <Input id="st-fee" value={String(s.delivery_fee ?? 0)} onChange={(e) => set({ delivery_fee: num(e.target.value) ?? 0 })} inputMode="numeric" dir="ltr" className="num text-right" />
          </Field>
          <Field label={`توصيل مجاني فوق (${s.currency_label})`} hint="اتركه فارغاً لإلغاء الميزة" htmlFor="st-free">
            <Input id="st-free" value={s.free_delivery_over?.toString() ?? ""} onChange={(e) => set({ free_delivery_over: num(e.target.value) })} inputMode="numeric" dir="ltr" className="num text-right" />
          </Field>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">محركات البحث والمشاركة (SEO)</h2>
        <Field label="عنوان الموقع" hint={`${(s.seo_title ?? "").length}/60 حرفاً`} htmlFor="st-seot">
          <Input id="st-seot" value={s.seo_title ?? ""} onChange={(e) => set({ seo_title: e.target.value })} />
        </Field>
        <Field label="وصف الموقع" hint={`${(s.seo_description ?? "").length}/160 حرفاً`} htmlFor="st-seod">
          <Textarea id="st-seod" value={s.seo_description ?? ""} onChange={(e) => set({ seo_description: e.target.value })} rows={3} className="min-h-0" />
        </Field>
        <Field label="كلمات مفتاحية" hint="افصل بينها بفاصلة" htmlFor="st-seok">
          <Input id="st-seok" value={s.seo_keywords ?? ""} onChange={(e) => set({ seo_keywords: e.target.value })} />
        </Field>
        <Field label="صورة المشاركة (تظهر عند مشاركة رابط الموقع)" hint="المقاس المثالي 1200×630">
          <ImageField value={s.og_image_url ? { url: s.og_image_url, path: paths.og_path } : null} onChange={(v) => { set({ og_image_url: v?.url ?? null }); setPaths((p) => ({ ...p, og_path: v?.path })); }} folder="brand" aspect="aspect-[1200/630]" />
        </Field>
      </Card>

      {footerBlock}
      {socialBlock}
      {bar}
    </div>
  );
}
