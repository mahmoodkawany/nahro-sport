import { CartView } from "@/components/store/cart-view";
import { getSettings } from "@/lib/data";

export const metadata = { title: "سلة المشتريات", robots: { index: false } };

export default async function CartPage() {
  const s = await getSettings();
  return (
    <CartView
      currency={s.currency_label}
      deliveryFee={s.delivery_fee}
      freeOver={s.free_delivery_over}
      whatsapp={s.whatsapp}
      ordersEnabled={s.orders_enabled}
      storeName={s.store_name}
    />
  );
}
