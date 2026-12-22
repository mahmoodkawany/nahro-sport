/** Page builder: the kinds of blocks a page can be made of, with their editable fields. */

export type ImageRef = { url: string; path?: string | null };

export type HeroData = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  primary_label?: string;
  primary_url?: string;
  secondary_label?: string;
  secondary_url?: string;
  image_url?: string | null;
  image_path?: string | null;
  overlay?: number;
  compact?: boolean;
};
export type ImageTextData = {
  title?: string;
  body?: string;
  image_url?: string | null;
  image_path?: string | null;
  image_side?: "start" | "end";
  button_label?: string;
  button_url?: string;
};
export type TextData = { title?: string; body?: string; align?: "start" | "center" };
export type GalleryData = { title?: string; images: (ImageRef & { caption?: string })[]; columns?: 2 | 3 | 4 };
export type BannerData = {
  mode?: "managed" | "inline";
  title?: string;
  subtitle?: string;
  image_url?: string | null;
  image_path?: string | null;
  button_label?: string;
  button_url?: string;
};
export type CardItem = { title: string; text?: string; image_url?: string | null; image_path?: string | null; url?: string };
export type CardsData = { title?: string; subtitle?: string; items: CardItem[] };
export type FeatureItem = { icon?: string; title: string; text?: string };
export type FeaturesData = { title?: string; subtitle?: string; items: FeatureItem[] };
export type ProductsData = {
  title?: string;
  subtitle?: string;
  source: "featured" | "latest" | "sale" | "bestseller" | "category";
  category_id?: string | null;
  limit?: number;
  link_label?: string;
  link_url?: string;
};
export type CategoriesData = { title?: string; subtitle?: string; limit?: number };
export type ContactData = { title?: string; subtitle?: string; show_form?: boolean; show_map?: boolean };
export type CtaData = { title: string; text?: string; button_label?: string; button_url?: string };

export type SectionDataMap = {
  hero: HeroData;
  image_text: ImageTextData;
  text: TextData;
  gallery: GalleryData;
  banner: BannerData;
  cards: CardsData;
  features: FeaturesData;
  products: ProductsData;
  categories: CategoriesData;
  contact: ContactData;
  cta: CtaData;
};
export type SectionType = keyof SectionDataMap;

export const SECTION_TYPES: { type: SectionType; label: string; hint: string }[] = [
  { type: "hero", label: "واجهة رئيسية (Hero)", hint: "عنوان كبير ووصف وأزرار مع صورة خلفية" },
  { type: "image_text", label: "صورة مع نص", hint: "صورة بجانب فقرة وزر" },
  { type: "text", label: "نص", hint: "عنوان وفقرات" },
  { type: "gallery", label: "معرض صور", hint: "مجموعة صور مع تعليق اختياري" },
  { type: "banner", label: "بانر إعلاني", hint: "بنرات الموقع أو بانر بمحتوى خاص" },
  { type: "cards", label: "بطاقات", hint: "بطاقات بصورة وعنوان ورابط" },
  { type: "features", label: "مميزات", hint: "أيقونات مع عنوان ووصف قصير" },
  { type: "products", label: "منتجات", hint: "مميزة أو أحدث أو عروض أو من قسم" },
  { type: "categories", label: "الأقسام", hint: "بطاقات أقسام المتجر" },
  { type: "contact", label: "معلومات التواصل", hint: "الهاتف وواتساب والعنوان والخريطة ونموذج المراسلة" },
  { type: "cta", label: "دعوة لاتخاذ إجراء (CTA)", hint: "شريط بعنوان وزر" },
];

export const sectionLabel = (type: string) => SECTION_TYPES.find((s) => s.type === type)?.label ?? type;

export function defaultSectionData<T extends SectionType>(type: T): SectionDataMap[T] {
  const d: { [K in SectionType]: SectionDataMap[K] } = {
    hero: { title: "عنوان جديد", subtitle: "", primary_label: "تسوّق الآن", primary_url: "/products", overlay: 55 },
    image_text: { title: "عنوان", body: "", image_side: "start" },
    text: { title: "عنوان", body: "", align: "start" },
    gallery: { title: "", images: [], columns: 3 },
    banner: { mode: "managed" },
    cards: { title: "", subtitle: "", items: [] },
    features: { title: "", subtitle: "", items: [] },
    products: { title: "منتجات مختارة", source: "featured", limit: 8 },
    categories: { title: "تسوّق حسب القسم", limit: 8 },
    contact: { title: "تواصل معنا", show_form: true, show_map: true },
    cta: { title: "عنوان الدعوة", text: "", button_label: "تسوّق الآن", button_url: "/products" },
  };
  return structuredClone(d[type]);
}

export const PRODUCT_SOURCES: { id: ProductsData["source"]; label: string }[] = [
  { id: "featured", label: "المنتجات المميزة" },
  { id: "latest", label: "أحدث المنتجات" },
  { id: "sale", label: "العروض والخصومات" },
  { id: "bestseller", label: "الأكثر مبيعاً" },
  { id: "category", label: "من قسم محدد" },
];

/** every storage path a section refers to (to clean up pictures that are no longer used) */
export function sectionImagePaths(data: Record<string, unknown>): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if ((k === "path" || k === "image_path") && typeof x === "string" && x) out.push(x);
        else walk(x);
      }
    }
  };
  walk(data);
  return out;
}

export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
