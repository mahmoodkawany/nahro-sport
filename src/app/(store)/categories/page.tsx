import { LayoutGrid } from "lucide-react";
import { PageHeader } from "@/components/store/catalog-view";
import { CategoryCards } from "@/components/store/sections/blocks";
import { EmptyState } from "@/components/ui/misc";
import { getCategories } from "@/lib/data";

export const metadata = { title: "الأقسام", description: "تسوّق حسب القسم: ملابس، أحذية، معدات لياقة، كمال أجسام وأكثر." };

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <>
      <PageHeader title="الأقسام" subtitle="اختر القسم الذي يناسب تمرينك" crumbs={[{ label: "الرئيسية", href: "/" }, { label: "الأقسام" }]} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        {categories.length ? <CategoryCards categories={categories} /> : <EmptyState icon={<LayoutGrid />} title="لا توجد أقسام بعد" />}
      </div>
    </>
  );
}
