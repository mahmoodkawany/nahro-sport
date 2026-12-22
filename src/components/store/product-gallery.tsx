"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name, badge }: { images: string[]; name: string; badge?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = images.length;
  const many = n > 1;

  const prev = useCallback(() => setI((v) => (v - 1 + n) % n), [n]);
  const next = useCallback(() => setI((v) => (v + 1) % n), [n]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      // right-to-left: the right arrow goes back
      if (e.key === "ArrowRight") prev();
      if (e.key === "ArrowLeft") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, prev, next]);

  const onTouchStart = (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current == null || !many) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 40) (dx > 0 ? next : prev)();
    touchX.current = null;
  };

  if (!n)
    return (
      <div className="relative grid aspect-square place-items-center rounded-[32px] bg-mist">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-mark.svg" alt="" className="w-1/3 opacity-15 grayscale" />
        {badge}
      </div>
    );

  return (
    <div className={cn("flex flex-col gap-3", many && "sm:flex-row-reverse sm:items-start")}>
      <div
        className="group relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-[32px] bg-mist"
        onMouseMove={(e) => {
          if (window.matchMedia("(hover: none)").matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        onClick={() => setLightbox(true)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img
            key={images[i]}
            src={images[i]}
            alt={`${name}${many ? ` — صورة ${i + 1}` : ""}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 size-full object-cover transition-transform duration-200"
            style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        </AnimatePresence>
        {badge}
        <span className="absolute bottom-4 left-4 grid size-10 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100 max-sm:opacity-100">
          <Expand className="size-4.5" />
        </span>
        {many && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="الصورة السابقة"
            >
              <ChevronRight className="size-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="الصورة التالية"
            >
              <ChevronLeft className="size-5" />
            </button>
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 sm:hidden">
              {images.map((_, k) => (
                <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-5 bg-ink" : "w-1.5 bg-ink/30")} />
              ))}
            </div>
          </>
        )}
      </div>

      {many && (
        <div className="flex gap-3 sm:w-24 sm:flex-col">
          {images.map((src, k) => (
            <button
              key={src}
              onClick={() => setI(k)}
              className={cn(
                "aspect-square w-20 overflow-hidden rounded-2xl border-2 bg-mist transition sm:w-full",
                k === i ? "border-ink" : "border-transparent opacity-70 hover:opacity-100",
              )}
              aria-label={`عرض الصورة ${k + 1}`}
              aria-current={k === i}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {lightbox && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(false)}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            role="dialog"
            aria-modal="true"
            aria-label={`صور ${name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              key={images[i]}
              src={images[i]}
              alt={name}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-h-[90dvh] max-w-[94vw] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              onClick={() => setLightbox(false)}
              aria-label="إغلاق"
            >
              <X className="size-6" />
            </button>
            {many && (
              <>
                <button
                  className="absolute top-1/2 right-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    prev();
                  }}
                  aria-label="الصورة السابقة"
                >
                  <ChevronRight className="size-6" />
                </button>
                <button
                  className="absolute top-1/2 left-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    next();
                  }}
                  aria-label="الصورة التالية"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <span className="num absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-sm text-white">
                  {i + 1} / {n}
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
