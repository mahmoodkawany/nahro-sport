import type { Metadata } from "next";
import { CatalogView, PageHeader } from "@/components/store/catalog-view";
import { BannerSlider } from "@/components/store/sections/banner-slider";
import { activeFilterCount, parseFilters } from "@/lib/catalog";
import { getActiveBanners } from "@/lib/data";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  if (f.sale) return { title: "العروض والخصومات" };
  if (f.q) return { title: `نتائج البحث: ${f.q}`, robots: { index: false } };
  return { title: "المنتجات", description: "تصفح كل منتجات المتجر: ملابس وأحذية ومعدات رياضية." };
}

export default async function ProductsPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const banners = activeFilterCount(filters) === 0 && filters.page === 1 ? await getActiveBanners("products") : [];
  const title = filters.sale ? "العروض والخصومات" : filters.featured ? "المنتجات المميزة" : filters.q ? `نتائج البحث عن «${filters.q}»` : "كل المنتجات";
  return (
    <>
      <PageHeader
        title={title}
        subtitle={filters.sale ? "أسعار خاصة لفترة محدودة على منتجات مختارة." : null}
        crumbs={[{ label: "الرئيسية", href: "/" }, { label: "المنتجات" }]}
      />
      {banners.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <BannerSlider banners={banners} />
        </div>
      )}
      <CatalogView filters={filters} basePath="/products" />
    </>
  );
}
