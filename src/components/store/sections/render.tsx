import type * as S from "@/lib/sections";
import type { PageSection, Settings } from "@/lib/types";
import {
  BannerSection,
  CardsSection,
  CategoriesSection,
  ContactSection,
  CtaSection,
  FeaturesSection,
  GallerySection,
  ImageTextSection,
  ProductsSection,
  TextSection,
} from "./blocks";
import { HeroSection } from "./hero";

export function Sections({ sections, settings }: { sections: PageSection[]; settings: Settings }) {
  return (
    <>
      {sections.map((s) => {
        const d = s.data as never;
        switch (s.type) {
          case "hero":
            return <HeroSection key={s.id} data={d as S.HeroData} logoMark="/brand/logo-mark-white.svg" />;
          case "image_text":
            return <ImageTextSection key={s.id} data={d as S.ImageTextData} />;
          case "text":
            return <TextSection key={s.id} data={d as S.TextData} />;
          case "gallery":
            return <GallerySection key={s.id} data={d as S.GalleryData} />;
          case "banner":
            return <BannerSection key={s.id} data={d as S.BannerData} />;
          case "cards":
            return <CardsSection key={s.id} data={d as S.CardsData} />;
          case "features":
            return <FeaturesSection key={s.id} data={d as S.FeaturesData} />;
          case "products":
            return <ProductsSection key={s.id} data={d as S.ProductsData} currency={settings.currency_label} />;
          case "categories":
            return <CategoriesSection key={s.id} data={d as S.CategoriesData} />;
          case "contact":
            return <ContactSection key={s.id} data={d as S.ContactData} settings={settings} />;
          case "cta":
            return <CtaSection key={s.id} data={d as S.CtaData} />;
          default:
            return null;
        }
      })}
    </>
  );
}
