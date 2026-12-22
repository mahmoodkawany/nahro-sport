import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import type { NavLink } from "@/lib/data";
import type { Category, Settings } from "@/lib/types";
import { telLink, whatsappLink } from "@/lib/whatsapp";
import { SocialLinks } from "./social-icons";

export function Footer({ settings: s, links, categories }: { settings: Settings; links: NavLink[]; categories: Category[] }) {
  const tel = telLink(s.phone);
  const wa = whatsappLink(s.whatsapp);
  const year = new Date().getFullYear();
  const showCats = s.footer_show_categories && categories.length > 0;
  return (
    <footer className="relative mt-24 overflow-hidden bg-ink text-white">
      <div className="bg-sweep absolute inset-x-0 top-0 h-1" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-40 size-[480px] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
      />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pt-16 pb-10 sm:px-6 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          {s.logo_white_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.logo_white_url} alt={s.store_name} className="h-14 w-auto" />
          ) : (
            <span className="text-2xl font-black">{s.store_name}</span>
          )}
          {s.footer_about && <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">{s.footer_about}</p>}
          <SocialLinks socials={s.socials} className="mt-6 flex flex-wrap gap-2" />
        </div>

        {links.length > 0 && (
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-extrabold">روابط سريعة</h3>
            <ul className="space-y-2.5 text-sm text-white/65">
              {links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} target={l.newTab ? "_blank" : undefined} className="transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showCats && (
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-sm font-extrabold">الأقسام</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-white/65 lg:grid-cols-1">
              {categories.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link href={`/categories/${encodeURIComponent(c.slug)}`} className="transition hover:text-white">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(s.phone || s.whatsapp || s.email || s.address) && (
          <div className={showCats ? "lg:col-span-3" : "lg:col-span-6"}>
            <h3 className="mb-4 text-sm font-extrabold">تواصل معنا</h3>
            <ul className="space-y-3 text-sm text-white/65">
              {s.phone && tel && (
                <li>
                  <a href={tel} className="flex items-center gap-2.5 hover:text-white">
                    <Phone className="size-4 text-accent" />
                    <span className="num">{s.phone}</span>
                  </a>
                </li>
              )}
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-white">
                    <svg viewBox="0 0 24 24" className="size-4 text-accent" fill="currentColor" aria-hidden>
                      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.3 11.3 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
                    </svg>
                    <span>واتساب</span>
                  </a>
                </li>
              )}
              {s.email && (
                <li>
                  <a href={`mailto:${s.email}`} className="flex items-center gap-2.5 hover:text-white">
                    <Mail className="size-4 text-accent" />
                    <span className="num">{s.email}</span>
                  </a>
                </li>
              )}
              {s.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
                  {s.map_url ? (
                    <a href={s.map_url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      {s.address}
                    </a>
                  ) : (
                    <span>{s.address}</span>
                  )}
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-white/50 sm:flex-row sm:px-6">
          <p>
            © <span className="num">{year}</span> {s.copyright || `${s.store_name}. جميع الحقوق محفوظة.`}
          </p>
          <p>{s.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
