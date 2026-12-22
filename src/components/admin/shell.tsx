"use client";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgePercent,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelBottom,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Shirt,
  Tags,
  UserCircle,
  Users,
  ListTree,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { can, type Permission } from "@/lib/permissions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: React.ElementType; perm?: Permission; badge?: "orders" | "messages" };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: "/admin", label: "لوحة المعلومات", icon: LayoutDashboard }] },
  {
    title: "المتجر",
    items: [
      { href: "/admin/orders", label: "الطلبات", icon: ShoppingCart, perm: "orders", badge: "orders" },
      { href: "/admin/products", label: "المنتجات", icon: Shirt, perm: "products" },
      { href: "/admin/categories", label: "الأقسام", icon: FolderTree, perm: "categories" },
      { href: "/admin/brands", label: "العلامات التجارية", icon: Tags, perm: "brands" },
      { href: "/admin/offers", label: "العروض والخصومات", icon: BadgePercent, perm: "offers" },
      { href: "/admin/customers", label: "العملاء", icon: Users, perm: "customers" },
    ],
  },
  {
    title: "المحتوى",
    items: [
      { href: "/admin/home", label: "الصفحة الرئيسية", icon: Home, perm: "home" },
      { href: "/admin/pages", label: "الصفحات", icon: FileText, perm: "pages" },
      { href: "/admin/menus", label: "القوائم", icon: ListTree, perm: "menus" },
      { href: "/admin/banners", label: "البنرات", icon: ImageIcon, perm: "banners" },
      { href: "/admin/footer", label: "الفوتر", icon: PanelBottom, perm: "footer" },
    ],
  },
  {
    title: "التواصل",
    items: [{ href: "/admin/messages", label: "الرسائل", icon: Mail, perm: "messages", badge: "messages" }],
  },
  {
    title: "النظام",
    items: [
      { href: "/admin/settings", label: "إعدادات الموقع", icon: Settings, perm: "settings" },
      { href: "/admin/users", label: "المستخدمون والصلاحيات", icon: ShieldCheck, perm: "users" },
      { href: "/admin/account", label: "حسابي", icon: UserCircle },
    ],
  },
];

export function AdminShell({
  user,
  permissions,
  badges,
  storeName,
  children,
}: {
  user: { name: string; email: string; role: string };
  permissions: string[];
  badges: { orders: number; messages: number };
  storeName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    setLeaving(true);
    await supabaseBrowser().auth.signOut();
    toast.success("تم تسجيل الخروج");
    router.replace("/admin/login");
    router.refresh();
  };

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav className="space-y-6">
      {GROUPS.map((g, gi) => {
        const items = g.items.filter((i) => !i.perm || can(permissions, i.perm));
        if (!items.length) return null;
        return (
          <div key={gi}>
            {g.title && <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-white/35">{g.title}</p>}
            <ul className="space-y-0.5">
              {items.map((i) => {
                const n = i.badge ? badges[i.badge] : 0;
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      className={cn(
                        "flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-bold transition",
                        active(i.href) ? "bg-white text-ink" : "text-white/70 hover:bg-white/[0.07] hover:text-white",
                      )}
                    >
                      <i.icon className={cn("size-[18px]", active(i.href) && "text-accent")} />
                      <span className="flex-1">{i.label}</span>
                      {n > 0 && <span className="bg-sweep num grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] leading-5 text-white">{n > 99 ? "99+" : n}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-ink">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark-white.svg" alt="" className="h-7 w-auto" />
          <span className="text-sm font-extrabold text-white">{storeName}</span>
        </Link>
        <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-lg text-white/60 hover:bg-white/10 lg:hidden" aria-label="إغلاق القائمة">
          <X className="size-5" />
        </button>
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto px-3 py-4">{nav}</div>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="bg-sweep grid size-9 shrink-0 place-items-center rounded-full text-sm font-black text-white">{user.name.trim().charAt(0) || "؟"}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user.name}</p>
            <p className="truncate text-xs text-white/45">{user.role}</p>
          </div>
          <button onClick={logout} disabled={leaving} className="grid size-9 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white" aria-label="تسجيل الخروج" title="تسجيل الخروج">
            <LogOut className="size-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#f4f4f6]">
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-64 lg:block print:hidden">{sidebar}</aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 w-72 lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="lg:pr-64 print:pr-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6 print:hidden">
          <button onClick={() => setOpen(true)} className="-ms-1 grid size-10 place-items-center rounded-xl hover:bg-mist lg:hidden" aria-label="فتح القائمة">
            <Menu className="size-6" />
          </button>
          <p className="truncate text-sm text-zinc-500">
            مرحباً، <span className="font-bold text-ink">{user.name}</span>
          </p>
          <Link href="/" target="_blank" className="ms-auto flex h-9 items-center gap-2 rounded-xl border border-line px-3 text-sm font-bold hover:bg-mist">
            <ExternalLink className="size-4" />
            <span className="hidden sm:inline">عرض الموقع</span>
          </Link>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
