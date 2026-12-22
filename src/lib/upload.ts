"use client";
import { supabaseBrowser } from "./supabase/client";

export type Uploaded = { url: string; path: string };

const MAX_SIDE = 1800;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/svg+xml"];
export const ACCEPT_ATTR = "image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml";

/** Shrinks big photos and converts them to WebP in the browser before upload (keeps the shop fast). */
async function compress(file: File): Promise<Blob> {
  if (file.type === "image/svg+xml" || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.84));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export function validateImage(file: File): string | null {
  if (!ACCEPTED.includes(file.type)) return "نوع الملف غير مدعوم. استخدم صورة JPG أو PNG أو WEBP.";
  if (file.size > 15 * 1024 * 1024) return "حجم الصورة كبير جداً (الحد 15 ميغابايت).";
  return null;
}

export async function uploadImage(file: File, folder: string): Promise<Uploaded> {
  const invalid = validateImage(file);
  if (invalid) throw new Error(invalid);
  const blob = await compress(file);
  const ext = blob.type === "image/webp" ? "webp" : (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const d = new Date();
  const path = `${folder}/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from("media").upload(path, blob, {
    contentType: blob.type || file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  const { data } = sb.storage.from("media").getPublicUrl(path);
  return { url: data.publicUrl, path };
}

/** best-effort removal of pictures that are no longer used */
export async function removeImages(paths: (string | null | undefined)[]) {
  const list = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (!list.length) return;
  await supabaseBrowser().storage.from("media").remove(list);
}

/** removes product pictures from storage unless another product still shows them (copies share pictures) */
export async function removeProductImagesIfUnused(images: { url: string; path: string | null }[]) {
  const withPath = images.filter((i): i is { url: string; path: string } => Boolean(i.path));
  if (!withPath.length) return;
  const { data } = await supabaseBrowser()
    .from("product_images")
    .select("url")
    .in(
      "url",
      withPath.map((i) => i.url),
    );
  const stillUsed = new Set((data ?? []).map((d) => d.url as string));
  await removeImages(withPath.filter((i) => !stillUsed.has(i.url)).map((i) => i.path));
}
