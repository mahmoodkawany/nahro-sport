import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { WhatsappFab } from "@/components/store/whatsapp-fab";
import { getCategories, getMenu, getSettings } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, header, footer, categories] = await Promise.all([getSettings(), getMenu("header"), getMenu("footer"), getCategories()]);
  const wa = whatsappLink(settings.whatsapp, `مرحباً ${settings.store_name}، لدي استفسار.`);
  const note =
    settings.free_delivery_over != null && settings.free_delivery_over > 0
      ? `توصيل مجاني للطلبات فوق ${formatPrice(settings.free_delivery_over, settings.currency_label)}`
      : settings.tagline || null;
  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        storeName={settings.store_name}
        logoUrl={settings.logo_url}
        links={header}
        categories={categories.map((c) => ({ name: c.name, slug: c.slug, icon: c.icon, image_url: c.image_url }))}
        phone={settings.phone}
        whatsappHref={wa}
        note={note}
      />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} links={footer} categories={categories} />
      {wa && <WhatsappFab href={wa} />}
    </div>
  );
}
