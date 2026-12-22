import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ink px-6 text-center text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark-white.svg" alt="" className="w-28 opacity-90" />
      <p className="text-sweep num mt-8 text-7xl font-black">404</p>
      <h1 className="mt-3 text-2xl font-extrabold">الصفحة غير موجودة</h1>
      <p className="mt-2 text-white/60">ربما تم نقل الصفحة أو حذفها.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="bg-sweep inline-flex h-12 items-center rounded-2xl px-6 font-bold">
          العودة للرئيسية
        </Link>
        <Link href="/products" className="inline-flex h-12 items-center rounded-2xl border border-white/20 px-6 font-bold hover:bg-white/10">
          تصفح المنتجات
        </Link>
      </div>
    </main>
  );
}
