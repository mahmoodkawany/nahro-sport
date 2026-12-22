"use client";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import type { HeroData } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { SmartLink } from "./common";

const ease = [0.22, 1, 0.36, 1] as const;

export function HeroSection({ data, logoMark }: { data: HeroData; logoMark: string }) {
  const reduce = useReducedMotion();
  const compact = Boolean(data.compact);
  const overlay = Math.min(Math.max(Number(data.overlay ?? 55), 0), 90) / 100;
  const hasImage = Boolean(data.image_url);
  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease } };

  return (
    <section className={cn("relative isolate overflow-hidden bg-ink text-white", compact ? "py-20 sm:py-24" : "min-h-[min(88dvh,760px)]")}>
      {hasImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img
            src={data.image_url!}
            alt=""
            className="absolute inset-0 -z-20 size-full object-cover"
            initial={reduce ? undefined : { scale: 1.08 }}
            animate={reduce ? undefined : { scale: 1 }}
            transition={{ duration: 1.6, ease }}
          />
          <div
            className="absolute inset-0 -z-10"
            style={{
              background: `linear-gradient(270deg, rgba(15,15,16,${overlay + 0.25}) 0%, rgba(15,15,16,${overlay}) 45%, rgba(15,15,16,${overlay * 0.35}) 100%)`,
            }}
          />
        </>
      ) : (
        <BrandBackdrop logoMark={logoMark} compact={compact} reduce={Boolean(reduce)} />
      )}

      <div
        className={cn(
          "relative mx-auto flex max-w-7xl flex-col justify-center px-4 sm:px-6",
          compact ? "items-center text-center" : "min-h-[min(88dvh,760px)] py-24",
        )}
      >
        <div className={cn(compact ? "max-w-2xl" : "max-w-2xl lg:max-w-3xl")}>
          {data.eyebrow && (
            <motion.span
              {...rise(0.05)}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[13px] font-bold text-white/85 backdrop-blur"
            >
              <span className="bg-sweep size-2 rounded-full" />
              {data.eyebrow}
            </motion.span>
          )}
          <motion.h1
            {...rise(0.12)}
            className={cn(
              "font-black tracking-tight text-balance",
              compact ? "text-4xl sm:text-5xl" : "text-[42px] leading-[1.15] sm:text-6xl sm:leading-[1.1] lg:text-7xl",
            )}
          >
            {data.title}
          </motion.h1>
          {data.subtitle && (
            <motion.p
              {...rise(0.22)}
              className={cn("mt-5 leading-8 text-white/70 text-pretty", compact ? "text-base sm:text-lg" : "max-w-xl text-lg sm:text-xl sm:leading-9")}
            >
              {data.subtitle}
            </motion.p>
          )}
          {(data.primary_label || data.secondary_label) && (
            <motion.div {...rise(0.32)} className={cn("mt-9 flex flex-wrap gap-3", compact && "justify-center")}>
              {data.primary_label && data.primary_url && (
                <SmartLink
                  href={data.primary_url}
                  className="bg-sweep group inline-flex h-14 items-center gap-2 rounded-2xl px-7 text-base font-extrabold text-white shadow-[0_16px_40px_-14px_var(--accent)] transition hover:brightness-110"
                >
                  {data.primary_label}
                  <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                </SmartLink>
              )}
              {data.secondary_label && data.secondary_url && (
                <SmartLink
                  href={data.secondary_url}
                  className="inline-flex h-14 items-center rounded-2xl border border-white/20 bg-white/5 px-7 text-base font-bold text-white backdrop-blur transition hover:bg-white/15"
                >
                  {data.secondary_label}
                </SmartLink>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

/** used when no hero picture is set: the logo's red sweep on charcoal, no stock photos */
function BrandBackdrop({ logoMark, compact, reduce }: { logoMark: string; compact: boolean; reduce: boolean }) {
  return (
    <div className="absolute inset-0 -z-10" aria-hidden>
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 30% 50%, black, transparent 75%)",
        }}
      />
      <motion.div
        className="bg-sweep absolute top-[-30%] left-[-62%] h-[160%] w-[58%] -rotate-[28deg] rounded-[48px] opacity-90 sm:left-[-25%] sm:w-[38%]"
        initial={reduce ? undefined : { x: "-30%", opacity: 0 }}
        animate={reduce ? undefined : { x: 0, opacity: 0.9 }}
        transition={{ duration: 1.1, ease }}
      />
      <motion.div
        className="absolute top-[-30%] left-[-6%] h-[160%] w-[7%] -rotate-[28deg] rounded-full bg-white/[0.06] sm:left-[8%]"
        initial={reduce ? undefined : { x: "-60%", opacity: 0 }}
        animate={reduce ? undefined : { x: 0, opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.15, ease }}
      />
      <div
        className="absolute -right-32 -bottom-40 size-[520px] rounded-full opacity-30 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
      />
      {!compact && (
        <motion.img
          src={logoMark}
          alt=""
          className="absolute bottom-[12%] left-[6%] hidden w-[30%] max-w-[420px] opacity-95 drop-shadow-[0_30px_60px_rgba(0,0,0,0.45)] lg:block"
          initial={reduce ? undefined : { opacity: 0, y: 30, rotate: -6 }}
          animate={reduce ? undefined : { opacity: 0.95, y: 0, rotate: 0 }}
          transition={{ duration: 1, delay: 0.35, ease }}
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink/80 to-transparent" />
    </div>
  );
}
