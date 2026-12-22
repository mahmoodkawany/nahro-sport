import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { isExternal } from "@/lib/links";
import { cn } from "@/lib/utils";

export function Paragraphs({ text, className }: { text?: string | null; className?: string }) {
  if (!text?.trim()) return null;
  return (
    <div className={cn("prose-ar", className)}>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  linkLabel,
  linkUrl,
  center,
  dark,
}: {
  title?: string;
  subtitle?: string;
  linkLabel?: string;
  linkUrl?: string;
  center?: boolean;
  dark?: boolean;
}) {
  if (!title && !subtitle) return null;
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-4 sm:mb-10", center && "flex-col items-center text-center")}>
      <div>
        {title && (
          <h2 className={cn("text-2xl font-black tracking-tight sm:text-[34px] sm:leading-tight", dark ? "text-white" : "text-ink")}>
            {title}
          </h2>
        )}
        {subtitle && <p className={cn("mt-2 text-[15px]", dark ? "text-white/60" : "text-zinc-500")}>{subtitle}</p>}
      </div>
      {linkLabel && linkUrl && !center && (
        <SmartLink href={linkUrl} className="group flex shrink-0 items-center gap-1.5 text-sm font-bold text-ink hover:text-accent">
          {linkLabel}
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
        </SmartLink>
      )}
    </div>
  );
}

export function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (isExternal(href))
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-7xl px-4 sm:px-6", className)}>{children}</div>;
}

/** only maps embeds from known providers are allowed into the page */
export function safeMapEmbed(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const src = raw.includes("<iframe") ? raw.match(/src=["']([^"']+)["']/)?.[1] : raw.trim();
  if (!src) return null;
  try {
    const u = new URL(src.replace(/&amp;/g, "&"));
    const ok =
      u.protocol === "https:" &&
      ((/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname.startsWith("/maps")) || u.hostname === "www.openstreetmap.org");
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}
