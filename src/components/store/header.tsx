"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LayoutGrid, Menu, Phone, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { cartCount, useCart } from "@/lib/cart";
import type { NavLink } from "@/lib/data";
import { cn } from "@/lib/utils";
import { SearchOverlay } from "./search-overlay";

export type HeaderCategory = { name: string; slug: string; icon: string | null; image_url: string | null };

export function Header({
  storeName,
  logoUrl,
  links,
  categories,
  phone,
  whatsappHref,
  note,
}: {
  storeName: string;
  logoUrl: string | null;
  links: NavLink[];
  categories: HeaderCategory[];
  phone: string | null;
  whatsappHref: string | null;
  note: string | null;
}) {
  const pathname = usePathname();
  const lines = useCart();
  const count = cartCount(lines);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close menus on navigation
  useEffect(() => {
    setMobileOpen(false);
    setCatsOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const openCats = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setCatsOpen(true);
  };
  const closeCatsSoon = () => {
    closeTimer.current = setTimeout(() => setCatsOpen(false), 150);
  };

  return (
    <>
      {(note || phone) && (
        <div className="bg-ink text-[12.5px] text-white/80">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <span className="truncate">{note}</span>
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex shrink-0 items-center gap-1.5 hover:text-white">
                <Phone className="size-3.5" />
                <span className="num">{phone}</span>
              </a>
            )}
          </div>
        </div>
      )}

      <header
        className={cn(
          "sticky top-0 z-40 border-b bg-white/90 backdrop-blur-xl transition-shadow",
          scrolled ? "border-line shadow-[0_6px_24px_-12px_rgba(0,0,0,0.18)]" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:px-6">
          <button
            className="-ms-2 grid size-10 place-items-center rounded-xl hover:bg-mist lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="فتح القائمة"
          >
            <Menu className="size-6" />
          </button>

          <Link href="/" className="flex h-11 shrink-0 items-center sm:h-[54px]" aria-label={`${storeName} — الرئيسية`}>
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={storeName} className="h-full w-auto" />
            ) : (
              <span className="text-xl font-black">{storeName}</span>
            )}
          </Link>

          <nav className="ms-6 hidden flex-1 items-center gap-1 lg:flex" aria-label="القائمة الرئيسية">
            {links.map((l) =>
              l.kind === "categories" && categories.length > 0 ? (
                <div key={l.href + l.label} className="relative" onMouseEnter={openCats} onMouseLeave={closeCatsSoon}>
                  <button
                    className={cn(
                      "flex h-10 items-center gap-1 rounded-xl px-3 text-[15px] font-bold transition hover:bg-mist",
                      isActive("/categories") && "text-accent",
                    )}
                    aria-expanded={catsOpen}
                    aria-haspopup="true"
                    onClick={() => setCatsOpen((v) => !v)}
                  >
                    {l.label}
                    <ChevronDown className={cn("size-4 transition-transform", catsOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {catsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16 }}
                        className="absolute top-full right-0 z-50 mt-2 w-[560px] rounded-3xl border border-line bg-white p-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25)]"
                      >
                        <div className="grid grid-cols-2 gap-1">
                          {categories.map((c) => (
                            <Link
                              key={c.slug}
                              href={`/categories/${encodeURIComponent(c.slug)}`}
                              className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-mist"
                            >
                              <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-ink transition group-hover:bg-accent group-hover:text-white">
                                {c.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={c.image_url} alt="" className="size-full object-cover" />
                                ) : (
                                  <Icon name={c.icon} className="size-5" />
                                )}
                              </span>
                              <span className="text-sm font-bold">{c.name}</span>
                            </Link>
                          ))}
                        </div>
                        <Link
                          href="/categories"
                          className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-mist py-3 text-sm font-bold hover:bg-zinc-200/70"
                        >
                          <LayoutGrid className="size-4" />
                          كل الأقسام
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  key={l.href + l.label}
                  href={l.href}
                  target={l.newTab ? "_blank" : undefined}
                  rel={l.newTab ? "noopener noreferrer" : undefined}
                  className={cn(
                    "relative flex h-10 items-center rounded-xl px-3 text-[15px] font-bold transition hover:bg-mist",
                    isActive(l.href) && l.kind !== "offers" && "text-accent",
                  )}
                >
                  {l.label}
                </Link>
              ),
            )}
          </nav>

          <div className="ms-auto flex items-center gap-1.5 lg:ms-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden h-10 w-56 items-center gap-2 rounded-xl border border-line bg-mist/70 px-3 text-sm text-zinc-500 transition hover:border-zinc-300 md:flex xl:w-64"
              aria-label="البحث عن منتج"
            >
              <Search className="size-4" />
              ابحث عن منتج…
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="grid size-10 place-items-center rounded-xl hover:bg-mist md:hidden"
              aria-label="البحث"
            >
              <Search className="size-[22px]" />
            </button>
            <Link
              href="/cart"
              className="relative grid size-10 place-items-center rounded-xl transition hover:bg-mist"
              aria-label={count ? `السلة (${count})` : "السلة"}
            >
              <ShoppingBag className="size-[22px]" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    className="bg-sweep num absolute -top-0.5 -left-0.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] leading-5 font-extrabold text-white"
                  >
                    {count > 99 ? "99+" : count}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 flex w-[86%] max-w-sm flex-col bg-white shadow-2xl lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              aria-label="القائمة"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={storeName} className="h-9 w-auto" />
                ) : (
                  <span className="text-lg font-black">{storeName}</span>
                )}
                <button className="grid size-10 place-items-center rounded-xl hover:bg-mist" onClick={() => setMobileOpen(false)} aria-label="إغلاق">
                  <X className="size-6" />
                </button>
              </div>
              <div className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
                <nav className="space-y-1">
                  {links
                    .filter((l) => l.kind !== "categories")
                    .map((l) => (
                      <Link
                        key={l.href + l.label}
                        href={l.href}
                        target={l.newTab ? "_blank" : undefined}
                        className={cn(
                          "flex h-12 items-center rounded-xl px-3 text-base font-bold hover:bg-mist",
                          isActive(l.href) && l.kind !== "offers" && "bg-accent-soft text-accent",
                        )}
                      >
                        {l.label}
                      </Link>
                    ))}
                </nav>
                {categories.length > 0 && (
                  <div className="mt-5 border-t border-line pt-5">
                    <p className="mb-2 px-3 text-xs font-bold tracking-wide text-zinc-400">الأقسام</p>
                    <div className="space-y-1">
                      {categories.map((c) => (
                        <Link
                          key={c.slug}
                          href={`/categories/${encodeURIComponent(c.slug)}`}
                          className="flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-bold hover:bg-mist"
                        >
                          <span className="grid size-8 place-items-center rounded-lg bg-mist">
                            <Icon name={c.icon} className="size-4" />
                          </span>
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {(phone || whatsappHref) && (
                <div className="grid grid-cols-2 gap-2 border-t border-line p-3">
                  {phone && (
                    <a
                      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                      className="flex h-11 items-center justify-center gap-2 rounded-xl bg-mist text-sm font-bold"
                    >
                      <Phone className="size-4" /> اتصل بنا
                    </a>
                  )}
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1fae54] text-sm font-bold text-white",
                        !phone && "col-span-2",
                      )}
                    >
                      واتساب
                    </a>
                  )}
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
