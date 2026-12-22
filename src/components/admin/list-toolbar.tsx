"use client";
import { Loader2, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

/** search box + filter selects that live in the URL (so links and back button work) */
export function ListToolbar({
  placeholder = "بحث…",
  filters = [],
  tabs,
}: {
  placeholder?: string;
  filters?: { name: string; label: string; options: { value: string; label: string }[] }[];
  tabs?: { name: string; options: { value: string; label: string; count?: number }[] };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");

  useEffect(() => setQ(sp.get("q") ?? ""), [sp]);

  const push = (patch: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) v ? p.set(k, v) : p.delete(k);
    p.delete("page");
    start(() => router.push(`${pathname}${p.size ? `?${p}` : ""}`));
  };

  return (
    <div className="mb-4 space-y-3">
      {tabs && (
        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.options.map((t) => {
            const on = (sp.get(tabs.name) ?? "") === t.value;
            return (
              <button
                key={t.value}
                onClick={() => push({ [tabs.name]: t.value })}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold transition",
                  on ? "bg-ink text-white" : "bg-white text-zinc-600 ring-1 ring-line hover:text-ink",
                )}
              >
                {t.label}
                {t.count != null && <span className={cn("num rounded-full px-1.5 text-[11px]", on ? "bg-white/20" : "bg-mist")}>{t.count}</span>}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <form
          className="relative min-w-56 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            push({ q: q.trim() });
          }}
        >
          {pending ? (
            <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-accent" />
          ) : (
            <Search className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-400" />
          )}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-line bg-white pr-9 pl-3 text-sm focus:border-accent focus:outline-none"
            aria-label="بحث"
          />
        </form>
        {filters.map((f) => (
          <select
            key={f.name}
            value={sp.get(f.name) ?? ""}
            onChange={(e) => push({ [f.name]: e.target.value })}
            className="h-10 rounded-xl border border-line bg-white px-3 text-sm font-bold focus:border-accent focus:outline-none"
            aria-label={f.label}
          >
            <option value="">{f.label}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
      </div>
    </div>
  );
}

export function Pager({ page, pages, total }: { page: number; pages: number; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  if (pages <= 1) return <p className="mt-4 text-sm text-zinc-500">الإجمالي: <span className="num">{total}</span></p>;
  const go = (n: number) => {
    const p = new URLSearchParams(sp.toString());
    if (n > 1) p.set("page", String(n));
    else p.delete("page");
    router.push(`${pathname}?${p}`);
  };
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm">
      <p className="text-zinc-500">
        الإجمالي: <span className="num">{total}</span> · صفحة <span className="num">{page}</span> من <span className="num">{pages}</span>
      </p>
      <div className="flex gap-2">
        <button onClick={() => go(page - 1)} disabled={page <= 1} className="h-9 rounded-xl border border-line bg-white px-3 font-bold disabled:opacity-40">
          السابق
        </button>
        <button onClick={() => go(page + 1)} disabled={page >= pages} className="h-9 rounded-xl border border-line bg-white px-3 font-bold disabled:opacity-40">
          التالي
        </button>
      </div>
    </div>
  );
}
