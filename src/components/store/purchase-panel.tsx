"use client";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import type { Color } from "@/lib/types";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

type P = {
  id: string;
  slug: string;
  name: string;
  image_url: string | null;
  final_price: number;
  stock: number;
  sizes: string[];
  colors: Color[];
};

export function PurchasePanel({
  product: p,
  currency,
  whatsapp,
  ordersEnabled,
  url,
}: {
  product: P;
  currency: string;
  whatsapp: string | null;
  ordersEnabled: boolean;
  url: string;
}) {
  const router = useRouter();
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const [color, setColor] = useState<string | null>(p.colors.length === 1 ? p.colors[0].name : null);
  const [qty, setQty] = useState(1);
  const [missing, setMissing] = useState<{ size?: boolean; color?: boolean }>({});
  const out = p.stock <= 0;
  const max = Math.max(1, Math.min(p.stock, 99));

  const check = () => {
    const m = { size: p.sizes.length > 0 && !size, color: p.colors.length > 0 && !color };
    setMissing(m);
    if (m.size || m.color) {
      toast.error(m.size && m.color ? "اختر المقاس واللون أولاً" : m.size ? "اختر المقاس أولاً" : "اختر اللون أولاً");
      return false;
    }
    return true;
  };

  const add = () => {
    if (!check()) return;
    cart.add({ product_id: p.id, slug: p.slug, name: p.name, image_url: p.image_url, price: p.final_price, stock: p.stock, size, color, quantity: qty });
    toast.success("تمت الإضافة إلى السلة", {
      description: `${p.name}${size ? ` · ${size}` : ""}${color ? ` · ${color}` : ""}`,
      action: { label: "عرض السلة", onClick: () => router.push("/cart") },
    });
  };

  const waText = [
    "مرحباً، أريد طلب هذا المنتج:",
    `• ${p.name}`,
    size && `• المقاس: ${size}`,
    color && `• اللون: ${color}`,
    `• الكمية: ${qty}`,
    `• السعر: ${formatPrice(p.final_price * qty, currency)}`,
    url,
  ]
    .filter(Boolean)
    .join("\n");
  const wa = whatsappLink(whatsapp, waText);

  return (
    <div className="space-y-6">
      {p.sizes.length > 0 && (
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-sm font-extrabold">المقاس</span>
            {size && <span className="text-sm text-zinc-500">{size}</span>}
          </div>
          <div className={cn("flex flex-wrap gap-2 rounded-2xl", missing.size && "ring-2 ring-red-500 ring-offset-4")}>
            {p.sizes.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSize(s);
                  setMissing((m) => ({ ...m, size: false }));
                }}
                disabled={out}
                aria-pressed={size === s}
                className={cn(
                  "h-11 min-w-13 rounded-xl border px-4 text-sm font-bold transition disabled:opacity-40",
                  size === s ? "border-ink bg-ink text-white" : "border-line hover:border-ink",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {p.colors.length > 0 && (
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-sm font-extrabold">اللون</span>
            {color && <span className="text-sm text-zinc-500">{color}</span>}
          </div>
          <div className={cn("flex flex-wrap gap-2.5 rounded-2xl", missing.color && "ring-2 ring-red-500 ring-offset-4")}>
            {p.colors.map((c) => (
              <button
                key={c.name}
                onClick={() => {
                  setColor(c.name);
                  setMissing((m) => ({ ...m, color: false }));
                }}
                disabled={out}
                title={c.name}
                aria-label={c.name}
                aria-pressed={color === c.name}
                className={cn(
                  "grid size-11 place-items-center rounded-full border-2 transition disabled:opacity-40",
                  color === c.name ? "border-ink" : "border-transparent hover:border-zinc-300",
                )}
              >
                <span className="grid size-8 place-items-center rounded-full ring-1 ring-black/10" style={{ background: c.hex }}>
                  {color === c.name && <Check className="size-4 text-white mix-blend-difference" />}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!out && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-extrabold">الكمية</span>
          <div className="flex h-11 items-center rounded-xl border border-line">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid size-11 place-items-center disabled:opacity-30"
              disabled={qty <= 1}
              aria-label="إنقاص الكمية"
            >
              <Minus className="size-4" />
            </button>
            <span className="num w-10 text-center font-extrabold" aria-live="polite">
              {qty}
            </span>
            <button
              onClick={() => setQty((q) => Math.min(max, q + 1))}
              className="grid size-11 place-items-center disabled:opacity-30"
              disabled={qty >= max}
              aria-label="زيادة الكمية"
            >
              <Plus className="size-4" />
            </button>
          </div>
          {p.stock > 0 && p.stock <= 5 && <span className="text-xs font-bold text-amber-600">متبقٍ {p.stock} فقط</span>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {out ? (
          <Button size="lg" variant="dark" disabled className="sm:col-span-2">
            نفدت الكمية
          </Button>
        ) : ordersEnabled ? (
          <Button size="lg" onClick={add} className={cn(!wa && "sm:col-span-2")}>
            <ShoppingBag />
            أضف إلى السلة
          </Button>
        ) : null}
        {wa && !out && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!check()) e.preventDefault();
            }}
            className={cn(
              "flex h-13 items-center justify-center gap-2 rounded-xl bg-[#1fae54] px-6 text-base font-bold text-white transition hover:bg-[#1a9a4a]",
              !ordersEnabled && "sm:col-span-2",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.4 12c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.3 11.3 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
            </svg>
            اطلب عبر واتساب
          </a>
        )}
      </div>
    </div>
  );
}
