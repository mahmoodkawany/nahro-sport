export const PERMISSIONS = [
  { id: "dashboard", label: "لوحة المعلومات" },
  { id: "products", label: "المنتجات" },
  { id: "categories", label: "الأقسام" },
  { id: "brands", label: "العلامات التجارية" },
  { id: "orders", label: "الطلبات" },
  { id: "customers", label: "العملاء" },
  { id: "pages", label: "الصفحات" },
  { id: "home", label: "الصفحة الرئيسية" },
  { id: "menus", label: "القوائم" },
  { id: "footer", label: "الفوتر" },
  { id: "banners", label: "البنرات" },
  { id: "offers", label: "العروض والخصومات" },
  { id: "messages", label: "الرسائل" },
  { id: "settings", label: "إعدادات الموقع" },
  { id: "users", label: "المستخدمون والصلاحيات" },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["id"];

export function can(perms: readonly string[], p: Permission): boolean {
  return perms.includes("*") || perms.includes(p);
}
