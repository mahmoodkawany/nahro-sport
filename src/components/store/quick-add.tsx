"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cart } from "@/lib/cart";

type Line = { product_id: string; slug: string; name: string; image_url: string | null; price: number; stock: number };

export function QuickAdd({ needsChoice, href, line }: { needsChoice: boolean; href: string; line: Line }) {
  const router = useRouter();
  const cls =
    "grid size-9 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50";
  if (needsChoice)
    return (
      <Link href={href} className={cls} aria-label={`اختر المقاس أو اللون لـ ${line.name}`} title="اختر المقاس واللون">
        <Plus className="size-4.5" />
      </Link>
    );
  return (
    <button
      className={cls}
      aria-label={`أضف ${line.name} إلى السلة`}
      title="أضف إلى السلة"
      onClick={() => {
        cart.add({ ...line, size: null, color: null, quantity: 1 });
        toast.success("تمت الإضافة إلى السلة", { description: line.name, action: { label: "عرض السلة", onClick: () => router.push("/cart") } });
      }}
    >
      <Plus className="size-4.5" />
    </button>
  );
}
