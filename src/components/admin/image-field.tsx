"use client";
import { ImagePlus, Loader2, RefreshCcw, Star, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { arabicError } from "@/lib/errors";
import { ACCEPT_ATTR, type Uploaded, uploadImage } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { SortableList } from "./sortable";

export type ImageValue = { url: string; path?: string | null } | null;

/** one picture: drag & drop or pick, preview, replace, remove */
export function ImageField({
  value,
  onChange,
  folder,
  aspect = "aspect-[16/9]",
  label = "اسحب الصورة هنا أو اضغط للاختيار",
  className,
  contain,
}: {
  value: ImageValue;
  onChange: (v: ImageValue) => void;
  folder: string;
  aspect?: string;
  label?: string;
  className?: string;
  contain?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  const handle = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      const up = await uploadImage(f, folder);
      onChange(up);
      toast.success("تم رفع الصورة");
    } catch (e) {
      toast.error(arabicError(e, "تعذّر رفع الصورة."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={className}>
      <input ref={input} type="file" accept={ACCEPT_ATTR} className="hidden" onChange={(e) => handle(e.target.files)} />
      {value?.url ? (
        <div className={cn("group relative overflow-hidden rounded-2xl border border-line bg-mist", aspect)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.url} alt="" className={cn("size-full", contain ? "object-contain p-3" : "object-cover")} />
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2 className="size-6 animate-spin text-accent" />
            </div>
          )}
          <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5">
            <button type="button" onClick={() => input.current?.click()} className="flex h-8 items-center gap-1.5 rounded-lg bg-white/95 px-2.5 text-xs font-bold shadow hover:bg-white">
              <RefreshCcw className="size-3.5" /> استبدال
            </button>
            <button type="button" onClick={() => onChange(null)} className="grid size-8 place-items-center rounded-lg bg-white/95 text-red-600 shadow hover:bg-red-50" aria-label="حذف الصورة">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            handle(e.dataTransfer.files);
          }}
          disabled={busy}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 text-center text-sm text-zinc-500 transition",
            aspect,
            over ? "border-accent bg-accent-soft text-accent" : "border-zinc-300 hover:border-zinc-400 hover:bg-mist",
          )}
        >
          {busy ? <Loader2 className="size-6 animate-spin text-accent" /> : <ImagePlus className="size-7" />}
          <span className="font-bold">{busy ? "جارٍ الرفع…" : label}</span>
          {!busy && <span className="text-xs text-zinc-400">JPG أو PNG أو WEBP</span>}
        </button>
      )}
    </div>
  );
}

export type GalleryImage = Uploaded & { key: string };

/** 1–3 product pictures: upload several at once, reorder by dragging, the first one is the main picture */
export function ProductImagesField({ value, onChange, max = 3 }: { value: GalleryImage[]; onChange: (v: GalleryImage[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);
  const room = max - value.length;

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    if (list.length > room) toast.error(`يمكن إضافة ${room === 1 ? "صورة واحدة" : `${room} صور`} فقط (الحد ${max} صور).`);
    const take = list.slice(0, Math.max(room, 0));
    if (!take.length) return;
    setUploading(take.length);
    const results: GalleryImage[] = [];
    for (const f of take) {
      try {
        const up = await uploadImage(f, "products");
        results.push({ ...up, key: up.path });
      } catch (e) {
        toast.error(arabicError(e, `تعذّر رفع ${f.name}`));
      }
      setUploading((n) => n - 1);
    }
    if (results.length) {
      onChange([...value, ...results].slice(0, max));
      toast.success(results.length === 1 ? "تم رفع الصورة" : `تم رفع ${results.length} صور`);
    }
    if (input.current) input.current.value = "";
  };

  const replace = async (files: FileList | null) => {
    const f = files?.[0];
    const key = replacing;
    if (!f || !key) return;
    try {
      const up = await uploadImage(f, "products");
      onChange(value.map((v) => (v.key === key ? { ...up, key: up.path } : v)));
      toast.success("تم استبدال الصورة");
    } catch (e) {
      toast.error(arabicError(e, "تعذّر رفع الصورة."));
    } finally {
      setReplacing(null);
      if (replaceInput.current) replaceInput.current.value = "";
    }
  };

  return (
    <div>
      <input ref={input} type="file" accept={ACCEPT_ATTR} multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
      <input ref={replaceInput} type="file" accept={ACCEPT_ATTR} className="hidden" onChange={(e) => replace(e.target.files)} />
      <SortableList
        grid
        items={value}
        getId={(i) => i.key}
        onReorder={onChange}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        render={(img, handle, i) => (
          <div className={cn("group relative aspect-square overflow-hidden rounded-2xl border-2 bg-mist", i === 0 ? "border-accent" : "border-line")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="size-full object-cover" />
            {replacing === img.key && (
              <div className="absolute inset-0 grid place-items-center bg-white/70">
                <Loader2 className="size-6 animate-spin text-accent" />
              </div>
            )}
            <div className="absolute top-2 right-2 rounded-lg bg-white/90 shadow">{handle}</div>
            {i === 0 ? (
              <span className="bg-sweep absolute top-2 left-2 flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold text-white">
                <Star className="size-3 fill-current" /> الرئيسية
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onChange([img, ...value.filter((v) => v.key !== img.key)])}
                className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold shadow hover:bg-white"
              >
                <Star className="size-3" /> اجعلها رئيسية
              </button>
            )}
            <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setReplacing(img.key);
                  replaceInput.current?.click();
                }}
                className="grid size-8 place-items-center rounded-lg bg-white/95 shadow hover:bg-white"
                aria-label="استبدال الصورة"
                title="استبدال"
              >
                <RefreshCcw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v.key !== img.key))}
                className="grid size-8 place-items-center rounded-lg bg-white/95 text-red-600 shadow hover:bg-red-50"
                aria-label="حذف الصورة"
                title="حذف"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      />
      {room > 0 && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            addFiles(e.dataTransfer.files);
          }}
          disabled={uploading > 0}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center text-sm text-zinc-500 transition",
            value.length > 0 && "mt-3",
            over ? "border-accent bg-accent-soft text-accent" : "border-zinc-300 hover:border-zinc-400 hover:bg-mist",
          )}
        >
          {uploading > 0 ? <Loader2 className="size-7 animate-spin text-accent" /> : <UploadCloud className="size-7" />}
          <span className="font-bold">{uploading > 0 ? `جارٍ رفع ${uploading === 1 ? "صورة" : `${uploading} صور`}…` : "اسحب الصور هنا أو اضغط للاختيار"}</span>
          <span className="text-xs text-zinc-400">
            حتى {max} صور · {value.length ? `يمكنك إضافة ${room === 1 ? "صورة واحدة" : `${room} صور`} أخرى` : "أول صورة تكون الرئيسية"}
          </span>
        </button>
      )}
      {value.length > 1 && <p className="mt-2 text-xs text-zinc-500">اسحب الصور لتغيير ترتيب ظهورها.</p>}
    </div>
  );
}
