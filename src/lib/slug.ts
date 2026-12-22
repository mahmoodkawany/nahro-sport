/**
 * Turns any title (Arabic or Latin) into a URL slug. Arabic letters are kept
 * (browsers show them fine), spaces become dashes, and characters that break
 * URLs are removed.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "") // harakat and tatweel
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isValidSlug(slug: string): boolean {
  return /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug) && slug.length <= 80;
}
