/** Normalises Iraqi and international numbers for wa.me links: "0770 123 4567" → "9647701234567". */
export function whatsappNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = `964${digits.slice(1)}`;
  else if (digits.length === 10 && digits.startsWith("7")) digits = `964${digits}`;
  digits = digits.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export function whatsappLink(raw: string | null | undefined, text?: string): string | null {
  const n = whatsappNumber(raw);
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** tel: link that keeps the number as written by the shop */
export function telLink(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.replace(/[^\d+]/g, "");
  return t.length >= 6 ? `tel:${t}` : null;
}
