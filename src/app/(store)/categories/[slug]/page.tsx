import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, PageHeader } from "@/components/store/catalog-view";
import { parseFilters } from "@/lib/catalog";
import { getCategories } from "@/lib/data";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function category(slug: string) {
  const s = decodeURIComponent(slug);
  return (await getCategories()).find((c) => c.slug === s) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await category((await params).slug);
  return c ? { title: c.name, description: c.description || `تسوّق ${c.name}` } : { title: "القسم غير موجود" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const c = await category(slug);
  if (!c) notFound();
  const filters = parseFilters(sp);
  return (
    <>
      <PageHeader
        title={c.name}
        subtitle={c.description || null}
        image={c.image_url}
        crumbs={[{ label: "الرئيسية", href: "/" }, { label: "الأقسام", href: "/categories" }, { label: c.name }]}
      />
      <CatalogView filters={{ ...filters, category: null }} basePath={`/categories/${encodeURIComponent(c.slug)}`} fixedCategory={c.slug} />
    </>
  );
}
