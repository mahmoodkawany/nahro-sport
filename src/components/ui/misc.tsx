import { Loader2 } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "accent" | "green" | "amber" | "blue" | "red" | "dark" | "violet";
}) {
  const tones = {
    neutral: "bg-zinc-100 text-zinc-700",
    accent: "bg-accent text-white",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/15",
    blue: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/15",
    red: "bg-red-50 text-red-700 ring-1 ring-red-600/15",
    violet: "bg-violet-50 text-violet-700 ring-1 ring-violet-600/15",
    dark: "bg-ink text-white",
  };
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap", tones[tone], className)}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-line bg-white", className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-zinc-200/70", className)} />;
}

export function Spinner({ className, label = "جارٍ التحميل…" }: { className?: string; label?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 py-10 text-sm text-zinc-500", className)} role="status">
      <Loader2 className="size-5 animate-spin text-accent" />
      {label}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-mist text-zinc-400 [&_svg]:size-7">{icon}</div>}
      <h3 className="text-base font-extrabold text-ink">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-sm leading-6 text-zinc-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
