import { Send } from "lucide-react";
import type { SocialKey } from "@/lib/types";

/** simple line glyphs for social links (lucide no longer ships brand marks) */
function Glyph({ k, className }: { k: SocialKey; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (k) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="5" {...p} />
          <circle cx="12" cy="12" r="4" {...p} />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5Z" {...p} />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 5" {...p} />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path
            d="M12 3c3 0 5 2.2 5 5.2v2.3l1.8-.5c.6 0 .8.7.3 1l-1.9 1.1c.6 1.6 1.8 2.9 3.3 3.4-.3.7-1.4 1-2.6 1.1l-.4 1.4c-1.1 0-2-.4-3 .3-.8.6-1.5 1.2-2.5 1.2s-1.7-.6-2.5-1.2c-1-.7-1.9-.3-3-.3l-.4-1.4c-1.2-.1-2.3-.4-2.6-1.1 1.5-.5 2.7-1.8 3.3-3.4L4.9 12c-.5-.3-.3-1 .3-1l1.8.5V8.2C7 5.2 9 3 12 3Z"
            {...p}
          />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" {...p} />
          <path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path d="M4 4l16 16M20 4 4 20" {...p} />
        </svg>
      );
    case "telegram":
      return <Send className={className} aria-hidden />;
  }
}

export const SOCIAL_LABELS: Record<SocialKey, string> = {
  instagram: "إنستغرام",
  facebook: "فيسبوك",
  tiktok: "تيك توك",
  snapchat: "سناب شات",
  youtube: "يوتيوب",
  x: "إكس (تويتر)",
  telegram: "تيليغرام",
};

export function SocialLinks({
  socials,
  className,
  itemClassName,
}: {
  socials: Partial<Record<SocialKey, string>>;
  className?: string;
  itemClassName?: string;
}) {
  const entries = (Object.keys(SOCIAL_LABELS) as SocialKey[]).filter((k) => socials[k] && /^https?:\/\//.test(socials[k]!));
  if (!entries.length) return null;
  return (
    <div className={className ?? "flex flex-wrap gap-2"}>
      {entries.map((k) => (
        <a
          key={k}
          href={socials[k]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={SOCIAL_LABELS[k]}
          title={SOCIAL_LABELS[k]}
          className={
            itemClassName ??
            "grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/80 transition hover:border-accent hover:bg-accent hover:text-white"
          }
        >
          <Glyph k={k} className="size-[18px]" />
        </a>
      ))}
    </div>
  );
}
