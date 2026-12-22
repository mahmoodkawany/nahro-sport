import { Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sections } from "@/components/store/sections/render";
import { getStaffSession } from "@/lib/auth";
import { getPage, getSettings } from "@/lib/data";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

async function load({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const preview = sp.preview === "1" && Boolean(await getStaffSession());
  return { page: await getPage({ slug: decodeURIComponent(slug) }, preview), preview };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page, preview } = await load(props);
  if (!page) return { title: "الصفحة غير موجودة" };
  return {
    title: page.page.seo_title ? { absolute: page.page.seo_title } : page.page.title,
    description: page.page.seo_description ?? undefined,
    robots: preview || page.page.status !== "published" ? { index: false } : undefined,
  };
}

export default async function CustomPage(props: Props) {
  const [{ page, preview }, settings] = await Promise.all([load(props), getSettings()]);
  if (!page) notFound();
  return (
    <>
      {preview && (
        <div className="sticky top-16 z-30 bg-amber-400 text-ink sm:top-[72px]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 text-sm font-bold sm:px-6">
            <span className="flex items-center gap-2">
              <Eye className="size-4" />
              معاينة {page.page.status === "draft" ? "— هذه الصفحة مسودة ولا يراها الزوار" : "— الأقسام المخفية تظهر هنا فقط"}
            </span>
            <Link href={`/admin/pages/${page.page.id}`} className="underline underline-offset-4">
              العودة للتحرير
            </Link>
          </div>
        </div>
      )}
      {page.sections.length ? (
        <Sections sections={page.sections} settings={settings} />
      ) : (
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-3xl font-black">{page.page.title}</h1>
        </div>
      )}
    </>
  );
}
