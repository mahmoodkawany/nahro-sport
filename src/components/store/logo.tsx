import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ src, name, className, href = "/" }: { src: string | null; name: string; className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", className)} aria-label={`${name} — الرئيسية`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-auto object-contain" />
      ) : (
        <span className="text-xl font-black">{name}</span>
      )}
    </Link>
  );
}
