const nf = new Intl.NumberFormat("en-US");

/** 25000 → "25,000 د.ع" (Western digits read best for prices in Iraq) */
export function formatPrice(value: number | null | undefined, currency = "د.ع"): string {
  if (value == null || !Number.isFinite(value)) return "";
  return `${nf.format(Math.round(value))} ${currency}`;
}

export function formatNumber(value: number | null | undefined): string {
  return value == null ? "0" : nf.format(value);
}

const dateFmt = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "" : dateFmt.format(d);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "" : dateTimeFmt.format(d);
}

/** percentage saved, rounded down so we never over-promise */
export function discountPercent(price: number, salePrice: number | null | undefined): number {
  if (!salePrice || salePrice >= price || price <= 0) return 0;
  return Math.floor(((price - salePrice) / price) * 100);
}

/** Arabic plural for counts: 1 منتج، 2 منتجان، 3-10 منتجات، 11+ منتجاً */
export function countLabel(n: number, forms: { one: string; two: string; few: string; many: string }): string {
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  const mod100 = n % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${formatNumber(n)} ${forms.few}`;
  return `${formatNumber(n)} ${forms.many}`;
}

export const productCount = (n: number) =>
  n === 0 ? "لا توجد منتجات" : countLabel(n, { one: "منتج واحد", two: "منتجان", few: "منتجات", many: "منتجاً" });
