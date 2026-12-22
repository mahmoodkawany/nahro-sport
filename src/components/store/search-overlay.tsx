"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";

type Result = {
  products: { slug: string; name: string; image_url: string | null; final_price: number; price: number; on_sale: boolean; category_name: string | null }[];
  categories: { slug: string; name: string }[];
  currency: string;
};

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setRes(null);
      setFailed(false);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setFailed(false);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!r.ok) throw new Error(String(r.status));
        setRes((await r.json()) as Result);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFailed(true);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    onClose();
    router.push(`/products?q=${encodeURIComponent(term)}`);
  };

  const empty = res && !res.products.length && !res.categories.length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] bg-ink/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="البحث"
        >
          <motion.div
            className="mx-auto mt-0 w-full max-w-2xl overflow-hidden bg-white shadow-2xl sm:mt-20 sm:rounded-3xl"
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={submit} className="flex items-center gap-3 border-b border-line px-4 sm:px-5">
              {loading ? <Loader2 className="size-5 animate-spin text-accent" /> : <Search className="size-5 text-zinc-400" />}
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث عن حذاء، ملابس، معدات…"
                className="h-16 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-400"
                aria-label="كلمة البحث"
                enterKeyHint="search"
              />
              <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-xl text-zinc-500 hover:bg-mist" aria-label="إغلاق">
                <X className="size-5" />
              </button>
            </form>

            <div className="scroll-thin max-h-[70dvh] overflow-y-auto p-2">
              {q.trim().length < 2 && <p className="px-3 py-8 text-center text-sm text-zinc-500">اكتب حرفين على الأقل لبدء البحث</p>}
              {failed && <p className="px-3 py-8 text-center text-sm text-red-600">تعذّر البحث الآن. حاول مجدداً.</p>}
              {empty && !loading && (
                <p className="px-3 py-8 text-center text-sm text-zinc-500">لا توجد نتائج لـ «{q.trim()}»</p>
              )}
              {res && res.categories.length > 0 && (
                <div className="flex flex-wrap gap-2 px-2 pt-2 pb-3">
                  {res.categories.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/categories/${encodeURIComponent(c.slug)}`}
                      onClick={onClose}
                      className="rounded-full bg-mist px-3.5 py-1.5 text-sm font-bold hover:bg-accent hover:text-white"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              {res?.products.map((p) => (
                <Link
                  key={p.slug}
                  href={`/products/${encodeURIComponent(p.slug)}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-mist"
                >
                  <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-mist">
                    {p.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt="" className="size-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{p.name}</span>
                    {p.category_name && <span className="block text-xs text-zinc-500">{p.category_name}</span>}
                  </span>
                  <span className="shrink-0 text-left">
                    <span className="block text-sm font-extrabold">{formatPrice(p.final_price, res.currency)}</span>
                    {p.on_sale && <span className="block text-xs text-zinc-400 line-through">{formatPrice(p.price, res.currency)}</span>}
                  </span>
                </Link>
              ))}
              {res && res.products.length > 0 && (
                <button
                  onClick={submit}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-accent hover:bg-accent-soft"
                >
                  عرض كل النتائج <ArrowLeft className="size-4" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
