"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { SmartLink } from "./common";

type B = { id: string; title: string; subtitle: string; image_url: string | null; button_label: string | null; button_url: string | null };

export function BannerSlider({ banners }: { banners: B[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  const b = banners[i];
  return (
    <div
      className="relative overflow-hidden rounded-[32px] bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={b.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="relative flex min-h-[260px] items-center sm:min-h-[340px]"
        >
          {b.image_url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.image_url} alt={b.title} className="absolute inset-0 size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-l from-ink/85 via-ink/50 to-transparent" />
            </>
          ) : (
            <div className="bg-sweep absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-mark-white.svg" alt="" aria-hidden className="absolute -bottom-12 left-6 w-80 opacity-10" />
            </div>
          )}
          {(b.title || b.subtitle || b.button_label) && (
            <div className="relative max-w-xl px-6 py-10 text-white sm:px-12">
              {b.title && <h2 className="text-3xl leading-tight font-black sm:text-5xl">{b.title}</h2>}
              {b.subtitle && <p className="mt-3 text-base leading-8 text-white/80 sm:text-lg">{b.subtitle}</p>}
              {b.button_label && b.button_url && (
                <SmartLink
                  href={b.button_url}
                  className="mt-7 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-sm font-extrabold text-ink transition hover:bg-accent hover:text-white"
                >
                  {b.button_label}
                  <ArrowLeft className="size-4" />
                </SmartLink>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {n > 1 && (
        <>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((x, k) => (
              <button
                key={x.id}
                onClick={() => setI(k)}
                aria-label={`البانر ${k + 1}`}
                className={cn("h-2 rounded-full transition-all", k === i ? "w-7 bg-white" : "w-2 bg-white/40 hover:bg-white/70")}
              />
            ))}
          </div>
          <div className="absolute bottom-3 left-4 hidden gap-2 sm:flex">
            <button
              onClick={() => setI((v) => (v - 1 + n) % n)}
              className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
              aria-label="السابق"
            >
              <ChevronRight className="size-5" />
            </button>
            <button
              onClick={() => setI((v) => (v + 1) % n)}
              className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
              aria-label="التالي"
            >
              <ChevronLeft className="size-5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
