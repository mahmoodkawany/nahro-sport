export type Color = { name: string; hex: string };

export type Settings = {
  id: number;
  store_name: string;
  tagline: string;
  logo_url: string | null;
  logo_white_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  map_url: string | null;
  map_embed_url: string | null;
  socials: Partial<Record<SocialKey, string>>;
  currency_label: string;
  accent_color: string;
  delivery_fee: number;
  free_delivery_over: number | null;
  orders_enabled: boolean;
  footer_about: string;
  footer_show_categories: boolean;
  copyright: string;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  og_image_url: string | null;
  updated_at: string;
};

export const SOCIAL_KEYS = ["instagram", "facebook", "tiktok", "snapchat", "youtube", "x", "telegram"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  image_path: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  logo_path: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  brand_id: string | null;
  price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  stock: number;
  sku: string | null;
  sizes: string[];
  colors: Color[];
  is_active: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  sold_count: number;
  created_at: string;
  updated_at: string;
};

/** a row of the catalog_products view */
export type CatalogProduct = Product & {
  on_sale: boolean;
  final_price: number;
  image_url: string | null;
  category_name: string | null;
  category_slug: string | null;
  brand_name: string | null;
  brand_slug: string | null;
};

export type ProductImage = {
  id: string;
  product_id: string;
  url: string;
  path: string | null;
  sort_order: number;
  is_primary: boolean;
};

export type PageKind = "home" | "about" | "contact" | "custom";
export type Page = {
  id: string;
  title: string;
  slug: string;
  kind: PageKind;
  status: "draft" | "published";
  seo_title: string | null;
  seo_description: string | null;
  show_in_header: boolean;
  show_in_footer: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type PageSection = {
  id: string;
  page_id: string;
  type: string;
  data: Record<string, unknown>;
  sort_order: number;
  is_visible: boolean;
};

export type LinkType = "home" | "products" | "categories" | "about" | "contact" | "offers" | "page" | "category" | "url";
export type MenuItem = {
  id: string;
  location: "header" | "footer";
  label: string;
  link_type: LinkType;
  page_id: string | null;
  category_id: string | null;
  url: string | null;
  sort_order: number;
  is_visible: boolean;
  open_new_tab: boolean;
};

export type Banner = {
  id: string;
  title: string;
  subtitle: string;
  image_url: string | null;
  image_path: string | null;
  button_label: string | null;
  button_url: string | null;
  placement: "home" | "products" | "all";
  is_active: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
};

export type OrderStatus = "new" | "processing" | "shipped" | "completed" | "cancelled";
export type Order = {
  id: string;
  number: number;
  customer_id: string | null;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  notes: string | null;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  size: string | null;
  color: string | null;
  line_total: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  orders_count?: number;
  total_spent?: number;
  last_order_at?: string | null;
};

export type Message = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  subject: string;
  body: string;
  is_read: boolean;
  is_archived: boolean;
  created_at: string;
};

export type Role = { id: string; name: string; permissions: string[]; is_system: boolean };
export type Staff = {
  user_id: string;
  email: string;
  display_name: string;
  role_id: string;
  is_active: boolean;
  created_at: string;
};
export type Invite = {
  email: string;
  role_id: string;
  display_name: string;
  code: string;
  kind: "invite" | "reset";
  attempts: number;
  expires_at: string;
  created_at: string;
};
