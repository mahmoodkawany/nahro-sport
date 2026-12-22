import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { getActiveBanners, getCategories, getProductsBySource } from "@/lib/data";
import type {
  BannerData,
  CardsData,
  CategoriesData,
  ContactData,
  CtaData,
  FeaturesData,
  GalleryData,
  ImageTextData,
  ProductsData,
  TextData,
} from "@/lib/sections";
import type { Settings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { telLink, whatsappLink } from "@/lib/whatsapp";
import { ProductGrid } from "../product-card";
import { Reveal } from "../reveal";
import { SocialLinks } from "../social-icons";
import { BannerSlider } from "./banner-slider";
import { Container, Paragraphs, SectionHeading, SmartLink, safeMapEmbed } from "./common";
import { ContactForm } from "./contact-form";

const sectionY = "py-14 sm:py-20";

export function TextSection({ data }: { data: TextData }) {
  if (!data.title && !data.body) return null;
  const center = data.align === "center";
  return (
    <section className={sectionY}>
      <Container className={cn("max-w-3xl", center && "text-center")}>
        <Reveal>
          {data.title && <h2 className="mb-5 text-2xl font-black sm:text-3xl">{data.title}</h2>}
          <Paragraphs text={data.body} className="text-[17px] leading-9 text-zinc-600" />
        </Reveal>
      </Container>
    </section>
  );
}

export function ImageTextSection({ data }: { data: ImageTextData }) {
  if (!data.title && !data.body && !data.image_url) return null;
  return (
    <section className={sectionY}>
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal className={cn(data.image_side === "end" && "lg:order-2")}>
          <div className="relative overflow-hidden rounded-[32px] bg-mist">
            {data.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.image_url} alt={data.title ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="grid aspect-[4/3] place-items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/logo-mark.svg" alt="" className="w-1/3 opacity-20" />
              </div>
            )}
            <div className="bg-sweep absolute bottom-0 left-0 h-2 w-1/3 rounded-tr-full" />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          {data.title && <h2 className="text-3xl font-black tracking-tight sm:text-4xl">{data.title}</h2>}
          <Paragraphs text={data.body} className="mt-5 text-[17px] leading-9 text-zinc-600" />
          {data.button_label && data.button_url && (
            <SmartLink
              href={data.button_url}
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-6 text-sm font-bold text-white transition hover:bg-accent"
            >
              {data.button_label}
              <ArrowLeft className="size-4" />
            </SmartLink>
          )}
        </Reveal>
      </Container>
    </section>
  );
}

export function GallerySection({ data }: { data: GalleryData }) {
  const images = (data.images ?? []).filter((i) => i?.url);
  if (!images.length) return null;
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[data.columns ?? 3];
  return (
    <section className={sectionY}>
      <Container>
        <SectionHeading title={data.title} />
        <div className={cn("grid grid-cols-2 gap-3 sm:gap-4", cols)}>
          {images.map((img, i) => (
            <Reveal key={img.url + i} delay={Math.min(i * 0.05, 0.3)}>
              <figure className="group overflow-hidden rounded-3xl bg-mist">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.caption ?? ""} loading="lazy" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                {img.caption && <figcaption className="px-4 py-3 text-sm font-medium text-zinc-600">{img.caption}</figcaption>}
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

export async function BannerSection({ data }: { data: BannerData }) {
  if (data.mode !== "inline") {
    const banners = await getActiveBanners("home");
    if (!banners.length) return null;
    return (
      <section className="py-8 sm:py-12">
        <Container>
          <BannerSlider banners={banners} />
        </Container>
      </section>
    );
  }
  if (!data.title && !data.image_url) return null;
  return (
    <section className="py-8 sm:py-12">
      <Container>
        <BannerSlider
          banners={[
            {
              id: "inline",
              title: data.title ?? "",
              subtitle: data.subtitle ?? "",
              image_url: data.image_url ?? null,
              button_label: data.button_label ?? null,
              button_url: data.button_url ?? null,
            },
          ]}
        />
      </Container>
    </section>
  );
}

export function CardsSection({ data }: { data: CardsData }) {
  const items = (data.items ?? []).filter((c) => c?.title);
  if (!items.length) return null;
  return (
    <section className={sectionY}>
      <Container>
        <SectionHeading title={data.title} subtitle={data.subtitle} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c, i) => {
            const body = (
              <>
                {c.image_url && (
                  <div className="overflow-hidden rounded-2xl bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image_url} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105" />
                  </div>
                )}
                <div className={cn("p-2", c.image_url && "pt-4")}>
                  <h3 className="text-lg font-extrabold">{c.title}</h3>
                  {c.text && <p className="mt-1.5 text-sm leading-7 text-zinc-500">{c.text}</p>}
                  {c.url && (
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-accent">
                      المزيد <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                    </span>
                  )}
                </div>
              </>
            );
            return (
              <Reveal key={i} delay={Math.min(i * 0.06, 0.3)}>
                {c.url ? (
                  <SmartLink href={c.url} className="group block h-full rounded-3xl border border-line bg-white p-3 transition hover:-translate-y-1 hover:shadow-xl">
                    {body}
                  </SmartLink>
                ) : (
                  <div className="group h-full rounded-3xl border border-line bg-white p-3">{body}</div>
                )}
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function FeaturesSection({ data }: { data: FeaturesData }) {
  const items = (data.items ?? []).filter((f) => f?.title);
  if (!items.length) return null;
  return (
    <section className={cn(sectionY, "relative overflow-hidden bg-ink text-white")}>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 right-1/3 size-[520px] rounded-full opacity-20 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
      />
      <Container className="relative">
        <SectionHeading title={data.title} subtitle={data.subtitle} center dark />
        <div className={cn("grid gap-3 sm:grid-cols-2", items.length >= 5 ? "lg:grid-cols-5" : items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {items.map((f, i) => (
            <Reveal key={i} delay={Math.min(i * 0.07, 0.35)}>
              <div className="group h-full rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-accent/60 hover:bg-white/[0.07]">
                <span className="bg-sweep grid size-12 place-items-center rounded-2xl text-white shadow-[0_10px_30px_-10px_var(--accent)]">
                  <Icon name={f.icon} className="size-6" />
                </span>
                <h3 className="mt-5 text-lg font-extrabold">{f.title}</h3>
                {f.text && <p className="mt-2 text-sm leading-7 text-white/60">{f.text}</p>}
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

export async function ProductsSection({ data, currency }: { data: ProductsData; currency: string }) {
  const items = await getProductsBySource(data.source ?? "latest", data.limit ?? 8, data.category_id);
  if (!items.length) return null;
  return (
    <section className={sectionY}>
      <Container>
        <SectionHeading title={data.title} subtitle={data.subtitle} linkLabel={data.link_label} linkUrl={data.link_url} />
        <ProductGrid items={items} currency={currency} />
      </Container>
    </section>
  );
}

export async function CategoriesSection({ data }: { data: CategoriesData }) {
  const all = await getCategories();
  const cats = all.slice(0, data.limit ?? 8);
  if (!cats.length) return null;
  return (
    <section className={sectionY}>
      <Container>
        <SectionHeading title={data.title} subtitle={data.subtitle} linkLabel={all.length > cats.length ? "كل الأقسام" : undefined} linkUrl="/categories" />
        <CategoryCards categories={cats} />
      </Container>
    </section>
  );
}

export function CategoryCards({
  categories,
}: {
  categories: { id: string; name: string; slug: string; icon: string | null; image_url: string | null; description?: string }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {categories.map((c, i) => (
        <Reveal key={c.id} delay={Math.min(i * 0.05, 0.3)}>
          <Link
            href={`/categories/${encodeURIComponent(c.slug)}`}
            className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-3xl bg-ink p-4 text-white sm:p-5"
          >
            {c.image_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
              </>
            ) : (
              <>
                <div className="bg-sweep absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100" />
                <Icon
                  name={c.icon}
                  className="absolute top-4 left-4 size-16 text-white/10 transition duration-500 group-hover:scale-110 group-hover:text-white/25 sm:size-20"
                />
              </>
            )}
            <div className="relative flex items-end justify-between gap-2">
              <div>
                {!c.image_url && (
                  <span className="mb-3 grid size-10 place-items-center rounded-xl bg-white/10 backdrop-blur transition group-hover:bg-white/20">
                    <Icon name={c.icon} className="size-5" />
                  </span>
                )}
                <h3 className="text-base leading-6 font-extrabold sm:text-lg">{c.name}</h3>
              </div>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 backdrop-blur transition group-hover:bg-white group-hover:text-ink">
                <ArrowLeft className="size-4" />
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function ContactSection({ data, settings: s }: { data: ContactData; settings: Settings }) {
  const tel = telLink(s.phone);
  const wa = whatsappLink(s.whatsapp, `مرحباً ${s.store_name}، لدي استفسار.`);
  const map = data.show_map !== false ? safeMapEmbed(s.map_embed_url) : null;
  const cards = [
    s.phone && tel && { icon: <Phone className="size-5" />, label: "الهاتف", value: s.phone, href: tel, ltr: true },
    wa && {
      icon: (
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.4 12c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.3 11.3 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
        </svg>
      ),
      label: "واتساب",
      value: "راسلنا مباشرة",
      href: wa,
      ltr: false,
    },
    s.email && { icon: <Mail className="size-5" />, label: "البريد الإلكتروني", value: s.email, href: `mailto:${s.email}`, ltr: true },
    s.address && { icon: <MapPin className="size-5" />, label: "العنوان", value: s.address, href: s.map_url || undefined, ltr: false },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string; href?: string; ltr: boolean }[];

  return (
    <section className={sectionY}>
      <Container>
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            {cards.map((c) => {
              const inner = (
                <>
                  <span className="bg-sweep grid size-12 shrink-0 place-items-center rounded-2xl text-white">{c.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-zinc-500">{c.label}</span>
                    <span className={cn("mt-0.5 block font-bold break-words", c.ltr && "num")}>{c.value}</span>
                  </span>
                </>
              );
              return c.href ? (
                <a
                  key={c.label}
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 rounded-3xl border border-line p-4 transition hover:border-accent/50 hover:shadow-lg"
                >
                  {inner}
                </a>
              ) : (
                <div key={c.label} className="flex items-center gap-4 rounded-3xl border border-line p-4">
                  {inner}
                </div>
              );
            })}
            {Object.values(s.socials ?? {}).some(Boolean) && (
              <div className="rounded-3xl bg-ink p-5">
                <p className="mb-3 text-sm font-bold text-white">تابعنا</p>
                <SocialLinks socials={s.socials} />
              </div>
            )}
            {!cards.length && !Object.values(s.socials ?? {}).some(Boolean) && (
              <p className="rounded-3xl bg-mist p-5 text-sm leading-7 text-zinc-500">أرسل رسالتك عبر النموذج وسيتواصل معك فريقنا.</p>
            )}
          </div>
          {data.show_form !== false && (
            <div className="rounded-[32px] border border-line bg-white p-5 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.2)] sm:p-8 lg:col-span-3">
              {data.title && <h2 className="text-2xl font-black">{data.title}</h2>}
              {data.subtitle && <p className="mt-1.5 text-sm text-zinc-500">{data.subtitle}</p>}
              <ContactForm className="mt-6" />
            </div>
          )}
        </div>
        {map && (
          <div className="mt-8 overflow-hidden rounded-[32px] border border-line bg-mist">
            <iframe
              src={map}
              title="موقعنا على الخريطة"
              className="h-[380px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        )}
      </Container>
    </section>
  );
}

export function CtaSection({ data }: { data: CtaData }) {
  if (!data.title) return null;
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Reveal>
          <div className="bg-sweep relative overflow-hidden rounded-[36px] px-6 py-12 text-white sm:px-12 sm:py-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark-white.svg" alt="" aria-hidden className="absolute -bottom-10 -left-10 w-72 opacity-10" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-3xl font-black sm:text-4xl">{data.title}</h2>
                {data.text && <p className="mt-3 text-base leading-8 text-white/80">{data.text}</p>}
              </div>
              {data.button_label && data.button_url && (
                <SmartLink
                  href={data.button_url}
                  className="inline-flex h-14 shrink-0 items-center gap-2 rounded-2xl bg-white px-7 text-base font-extrabold text-ink transition hover:bg-ink hover:text-white"
                >
                  {data.button_label}
                  <ArrowLeft className="size-5" />
                </SmartLink>
              )}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
