import Link from "next/link";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-4 py-10">
      <div className="bg-sweep absolute top-[-40%] left-[-15%] h-[180%] w-[30%] -rotate-[28deg] rounded-[48px] opacity-80" aria-hidden />
      <div
        className="absolute -right-40 -bottom-40 size-[520px] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
        aria-hidden
      />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mx-auto mb-8 block w-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-white.svg" alt="نهرو سبورت" className="w-full" />
        </Link>
        <div className="rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-black">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm leading-6 text-zinc-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
