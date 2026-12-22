import { HeroSection } from "@/components/store/sections/hero";
import { Sections } from "@/components/store/sections/render";
import { getPage, getSettings } from "@/lib/data";

export default async function HomePage() {
  const [page, settings] = await Promise.all([getPage({ kind: "home" }), getSettings()]);
  if (!page || !page.sections.length)
    return (
      <HeroSection
        logoMark="/brand/logo-mark-white.svg"
        data={{
          eyebrow: settings.store_name,
          title: "قوة الأداء تبدأ من اختيارك",
          subtitle: "اكتشف عالم نهرو سبورت، حيث تلتقي الجودة والأداء والتميز في كل خطوة.",
          primary_label: "تسوّق الآن",
          primary_url: "/products",
        }}
      />
    );
  return <Sections sections={page.sections} settings={settings} />;
}
