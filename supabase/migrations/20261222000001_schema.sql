-- =============================================================================
-- نهرو سبورت — schema
-- The browser talks to Supabase with the public (anon) key only. Everything is
-- protected by row level security:
--   * visitors read published content and place orders / send messages through
--     SECURITY DEFINER functions that validate and price everything server-side;
--   * staff sign in with Supabase Auth; what they may change depends on their role.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- staff, roles, permissions
-- ---------------------------------------------------------------------------
create table public.roles (
  id          text primary key,
  name        text not null,
  permissions text[] not null default '{}',
  is_system   boolean not null default false
);

create table public.admin_users (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text not null default '',
  role_id      text not null references public.roles(id),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- invites and password resets: the owner creates a code and gives it to the person,
-- who then chooses their own password on /admin/join. Nothing depends on email delivery.
create table public.admin_invites (
  email        text primary key check (email = lower(email) and position('@' in email) > 1),
  role_id      text not null references public.roles(id),
  display_name text not null default '',
  code         text not null,
  kind         text not null default 'invite' check (kind in ('invite', 'reset')),
  attempts     int not null default 0,
  expires_at   timestamptz not null default now() + interval '7 days',
  invited_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- one-time key that lets the shop owner create the first account (removed after use)
create table public.setup_key (
  key        text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.admin_permissions()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce((
    select r.permissions from public.admin_users a
      join public.roles r on r.id = a.role_id
     where a.user_id = auth.uid() and a.is_active
  ), '{}'::text[]);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid() and is_active);
$$;

create or replace function public.has_perm(p text)
returns boolean language sql stable security definer set search_path = '' as $$
  select '*' = any(public.admin_permissions()) or p = any(public.admin_permissions());
$$;

create or replace function public.setup_needed()
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.admin_users);
$$;

-- creates (or re-passwords) a confirmed email account; internal, never granted to clients
create or replace function public._upsert_staff_account(p_email text, p_password text, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if length(coalesce(p_password, '')) < 8 then raise exception 'weak_password'; end if;
  if length(p_password) > 72 then raise exception 'long_password'; end if;
  select id into v_uid from auth.users where lower(email) = p_email limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', p_email,
            extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', p_name),
            now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_uid, v_uid::text,
            jsonb_build_object('sub', v_uid::text, 'email', p_email, 'email_verified', true),
            'email', now(), now(), now());
  else
    update auth.users
       set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           banned_until = null,
           updated_at = now()
     where id = v_uid;
  end if;
  return v_uid;
end $$;

create or replace function public.setup_owner(p_key text, p_email text, p_password text, p_name text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(coalesce(p_email, ''))); v_uid uuid;
begin
  lock table public.admin_users in exclusive mode;
  if exists (select 1 from public.admin_users) then raise exception 'already_setup'; end if;
  if not exists (select 1 from public.setup_key where upper(key) = upper(trim(coalesce(p_key, '')))) then raise exception 'invalid_setup_key'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  v_uid := public._upsert_staff_account(v_email, p_password, left(trim(coalesce(p_name, '')), 80));
  insert into public.admin_users (user_id, email, display_name, role_id)
  values (v_uid, v_email, left(trim(coalesce(p_name, '')), 80), 'owner');
  delete from public.setup_key where key is not null; -- the API refuses DELETE without WHERE
  return true;
end $$;

-- returns 'ok' or 'wrong_code' (a wrong code is counted, so it cannot raise)
create or replace function public.join_staff(p_email text, p_code text, p_password text, p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_inv public.admin_invites;
  v_uid uuid;
  v_name text;
begin
  select * into v_inv from public.admin_invites where email = v_email for update;
  if not found or v_inv.expires_at < now() then raise exception 'invalid_invite'; end if;
  if v_inv.attempts >= 5 then raise exception 'invite_locked'; end if;
  if v_inv.code <> upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) then
    update public.admin_invites set attempts = attempts + 1 where email = v_email;
    return 'wrong_code';
  end if;
  v_name := coalesce(nullif(left(trim(coalesce(p_name, '')), 80), ''), v_inv.display_name);
  v_uid := public._upsert_staff_account(v_email, p_password, v_name);
  insert into public.admin_users (user_id, email, display_name, role_id)
  values (v_uid, v_email, v_name, v_inv.role_id)
  on conflict (user_id) do update
    set is_active = true,
        display_name = excluded.display_name,
        role_id = case when v_inv.kind = 'invite' then excluded.role_id else public.admin_users.role_id end;
  delete from public.admin_invites where email = v_email;
  return 'ok';
end $$;

create or replace function public.update_my_name(p_name text)
returns void language sql security definer set search_path = '' as $$
  update public.admin_users set display_name = left(trim(coalesce(p_name, '')), 80) where user_id = auth.uid();
$$;

-- the shop always keeps at least one active owner
create or replace function public.keep_an_owner()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.admin_users where role_id = 'owner' and is_active) then
    raise exception 'last_owner';
  end if;
  return null;
end $$;
create constraint trigger admin_users_keep_owner
  after update or delete on public.admin_users
  deferrable initially deferred
  for each row execute function public.keep_an_owner();

-- ---------------------------------------------------------------------------
-- site settings (one row)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id                 int primary key default 1 check (id = 1),
  store_name         text not null default 'نهرو سبورت',
  tagline            text not null default '',
  logo_url           text,
  logo_white_url     text,
  phone              text,
  whatsapp           text,
  email              text,
  address            text,
  map_url            text,
  map_embed_url      text,
  socials            jsonb not null default '{}'::jsonb,
  currency_label     text not null default 'د.ع',
  accent_color       text not null default '#E10600' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  delivery_fee       int not null default 0 check (delivery_fee >= 0),
  free_delivery_over int check (free_delivery_over is null or free_delivery_over >= 0),
  orders_enabled     boolean not null default true,
  footer_about       text not null default '',
  footer_show_categories boolean not null default true,
  copyright          text not null default '',
  seo_title          text,
  seo_description    text,
  seo_keywords       text,
  og_image_url       text,
  updated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- catalogue
-- ---------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 80),
  slug        text not null unique check (slug ~ '^[^/?#\s]+$'),
  description text not null default '',
  image_url   text,
  image_path  text,
  icon        text,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.brands (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 80),
  slug       text not null unique check (slug ~ '^[^/?#\s]+$'),
  logo_url   text,
  logo_path  text,
  sort_order int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 1 and 160),
  slug          text not null unique check (slug ~ '^[^/?#\s]+$'),
  description   text not null default '',
  category_id   uuid references public.categories(id) on delete set null,
  brand_id      uuid references public.brands(id) on delete set null,
  price         int not null check (price >= 0),
  sale_price    int check (sale_price is null or (sale_price >= 0 and sale_price < price)),
  sale_ends_at  timestamptz,
  stock         int not null default 0 check (stock >= 0),
  sku           text unique,
  sizes         text[] not null default '{}',
  colors        jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  is_active     boolean not null default true,
  is_featured   boolean not null default false,
  is_bestseller boolean not null default false,
  sold_count    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_brand_idx on public.products (brand_id);
create index products_created_idx on public.products (created_at desc);

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url        text not null,
  path       text,
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_primary on public.product_images (product_id) where is_primary;

-- one, two or three pictures per product
create or replace function public.limit_product_images()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.product_images where product_id = new.product_id) > 3 then
    raise exception 'too_many_images';
  end if;
  return null;
end $$;
create constraint trigger product_images_limit
  after insert on public.product_images
  deferrable initially deferred
  for each row execute function public.limit_product_images();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

-- what the shop shows: the price after any running discount, the main picture, names
create view public.catalog_products with (security_invoker = true) as
select
  p.*,
  (p.sale_price is not null and (p.sale_ends_at is null or p.sale_ends_at > now())) as on_sale,
  case when p.sale_price is not null and (p.sale_ends_at is null or p.sale_ends_at > now())
       then p.sale_price else p.price end as final_price,
  (select i.url from public.product_images i where i.product_id = p.id
    order by i.is_primary desc, i.sort_order, i.created_at limit 1) as image_url,
  c.name as category_name, c.slug as category_slug,
  b.name as brand_name, b.slug as brand_slug
from public.products p
left join public.categories c on c.id = p.category_id
left join public.brands b on b.id = p.brand_id;

-- filter choices for the products page (only what active products actually have)
create or replace function public.catalog_facets()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'sizes', coalesce((select jsonb_agg(distinct s order by s) from public.products p, unnest(p.sizes) s where p.is_active), '[]'::jsonb),
    'colors', coalesce((select jsonb_agg(distinct jsonb_build_object('name', c->>'name', 'hex', c->>'hex'))
                          from public.products p, jsonb_array_elements(p.colors) c where p.is_active and c ? 'name'), '[]'::jsonb),
    'min_price', (select min(final_price) from public.catalog_products where is_active),
    'max_price', (select max(final_price) from public.catalog_products where is_active)
  );
$$;

-- ---------------------------------------------------------------------------
-- pages (CMS), menus, banners
-- ---------------------------------------------------------------------------
create table public.pages (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (length(trim(title)) between 1 and 120),
  slug            text not null unique check (slug ~ '^[^/?#\s]+$'),
  kind            text not null default 'custom' check (kind in ('home', 'about', 'contact', 'custom')),
  status          text not null default 'draft' check (status in ('draft', 'published')),
  seo_title       text,
  seo_description text,
  show_in_header  boolean not null default false,
  show_in_footer  boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  published_at    timestamptz
);
create unique index pages_one_system_kind on public.pages (kind) where kind <> 'custom';
create trigger pages_touch before update on public.pages for each row execute function public.touch_updated_at();

create table public.page_sections (
  id         uuid primary key default gen_random_uuid(),
  page_id    uuid not null references public.pages(id) on delete cascade,
  type       text not null check (type in ('hero', 'image_text', 'text', 'gallery', 'banner', 'cards', 'products',
                                           'categories', 'contact', 'cta', 'features')),
  data       jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  is_visible boolean not null default true
);
create index page_sections_page_idx on public.page_sections (page_id, sort_order);

create table public.menu_items (
  id           uuid primary key default gen_random_uuid(),
  location     text not null check (location in ('header', 'footer')),
  label        text not null check (length(trim(label)) between 1 and 60),
  link_type    text not null check (link_type in ('home', 'products', 'categories', 'about', 'contact', 'offers', 'page', 'category', 'url')),
  page_id      uuid references public.pages(id) on delete cascade,
  category_id  uuid references public.categories(id) on delete cascade,
  url          text,
  sort_order   int not null default 0,
  is_visible   boolean not null default true,
  open_new_tab boolean not null default false,
  created_at   timestamptz not null default now(),
  check (link_type <> 'page' or page_id is not null),
  check (link_type <> 'category' or category_id is not null),
  check (link_type <> 'url' or url ~* '^(https?://|/|mailto:|tel:)')
);

create table public.banners (
  id           uuid primary key default gen_random_uuid(),
  title        text not null default '',
  subtitle     text not null default '',
  image_url    text,
  image_path   text,
  button_label text,
  button_url   text,
  placement    text not null default 'home' check (placement in ('home', 'products', 'all')),
  is_active    boolean not null default true,
  sort_order   int not null default 0,
  starts_at    timestamptz,
  ends_at      timestamptz,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- customers, orders, messages
-- ---------------------------------------------------------------------------
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null unique,
  email      text,
  city       text,
  address    text,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  number        bigint generated always as identity (start with 1001) unique,
  customer_id   uuid references public.customers(id) on delete set null,
  customer_name text not null,
  phone         text not null,
  city          text not null,
  address       text not null,
  notes         text,
  status        text not null default 'new' check (status in ('new', 'processing', 'shipped', 'completed', 'cancelled')),
  subtotal      int not null,
  delivery_fee  int not null default 0,
  total         int not null,
  admin_notes   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (phone, created_at desc);
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  product_id   uuid references public.products(id) on delete set null,
  product_name text not null,
  image_url    text,
  unit_price   int not null,
  quantity     int not null check (quantity > 0),
  size         text,
  color        text,
  line_total   int not null
);
create index order_items_order_idx on public.order_items (order_id);

-- cancelling an order puts its items back in stock; un-cancelling takes them out again
create or replace function public.orders_restock()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if old.status <> 'cancelled' and new.status = 'cancelled' then
    for v in select product_id, quantity from public.order_items where order_id = new.id and product_id is not null loop
      update public.products set stock = stock + v.quantity, sold_count = greatest(sold_count - v.quantity, 0) where id = v.product_id;
    end loop;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    for v in select i.product_id, i.quantity, p.name, p.stock from public.order_items i join public.products p on p.id = i.product_id
              where i.order_id = new.id for update of p loop
      if v.stock < v.quantity then raise exception 'out_of_stock:%', v.name; end if;
      update public.products set stock = stock - v.quantity, sold_count = sold_count + v.quantity where id = v.product_id;
    end loop;
  end if;
  return new;
end $$;
create trigger orders_restock after update of status on public.orders for each row execute function public.orders_restock();

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text,
  email       text,
  subject     text not null default '',
  body        text not null,
  is_read     boolean not null default false,
  is_archived boolean not null default false,
  created_at  timestamptz not null default now()
);
create index messages_created_idx on public.messages (created_at desc);

create view public.customer_stats with (security_invoker = true) as
select c.*,
  (select count(*) from public.orders o where o.customer_id = c.id) as orders_count,
  (select coalesce(sum(o.total), 0) from public.orders o where o.customer_id = c.id and o.status <> 'cancelled') as total_spent,
  (select max(o.created_at) from public.orders o where o.customer_id = c.id) as last_order_at
from public.customers c;

-- ---------------------------------------------------------------------------
-- placing an order: prices, stock and delivery are decided here, never by the browser
-- ---------------------------------------------------------------------------
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(trim(coalesce(p->>'name', '')), 100);
  v_phone text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g');
  v_city text := left(trim(coalesce(p->>'city', '')), 80);
  v_address text := left(trim(coalesce(p->>'address', '')), 300);
  v_notes text := nullif(left(trim(coalesce(p->>'notes', '')), 500), '');
  v_settings public.site_settings;
  v_item jsonb;
  v_product public.products;
  v_qty int;
  v_size text;
  v_color text;
  v_price int;
  v_subtotal int := 0;
  v_fee int;
  v_customer uuid;
  v_order public.orders;
  v_image text;
  v_lines jsonb := '[]'::jsonb;
  v_line jsonb;
begin
  select * into v_settings from public.site_settings where id = 1;
  if v_settings is not null and not v_settings.orders_enabled then raise exception 'orders_closed'; end if;
  if length(v_name) < 2 then raise exception 'invalid_name'; end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) not between 7 and 15 then raise exception 'invalid_phone'; end if;
  if length(v_city) < 2 then raise exception 'invalid_city'; end if;
  if length(v_address) < 3 then raise exception 'invalid_address'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') not between 1 and 50 then raise exception 'empty_cart'; end if;
  -- a phone may not flood the shop
  if (select count(*) from public.orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'too_many_orders';
  end if;

  for v_item in select * from jsonb_array_elements(p->'items') loop
    v_qty := coalesce((v_item->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 99 then raise exception 'invalid_quantity'; end if;
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid and is_active for update;
    if not found then raise exception 'product_unavailable'; end if;
    if v_product.stock < v_qty then
      raise exception 'out_of_stock:%', v_product.name;
    end if;
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');
    v_color := nullif(trim(coalesce(v_item->>'color', '')), '');
    if cardinality(v_product.sizes) > 0 and (v_size is null or not v_size = any(v_product.sizes)) then raise exception 'choose_size:%', v_product.name; end if;
    if jsonb_array_length(v_product.colors) > 0 and (v_color is null or not exists (
         select 1 from jsonb_array_elements(v_product.colors) c where c->>'name' = v_color)) then
      raise exception 'choose_color:%', v_product.name;
    end if;
    v_price := case when v_product.sale_price is not null and (v_product.sale_ends_at is null or v_product.sale_ends_at > now())
                    then v_product.sale_price else v_product.price end;
    select url into v_image from public.product_images where product_id = v_product.id order by is_primary desc, sort_order limit 1;
    update public.products set stock = stock - v_qty, sold_count = sold_count + v_qty where id = v_product.id;
    v_subtotal := v_subtotal + v_price * v_qty;
    v_lines := v_lines || jsonb_build_object('product_id', v_product.id, 'product_name', v_product.name, 'image_url', v_image,
      'unit_price', v_price, 'quantity', v_qty, 'size', v_size, 'color', v_color, 'line_total', v_price * v_qty);
  end loop;

  v_fee := coalesce(v_settings.delivery_fee, 0);
  if v_settings.free_delivery_over is not null and v_subtotal >= v_settings.free_delivery_over then v_fee := 0; end if;

  insert into public.customers (name, phone, city, address)
  values (v_name, v_phone, v_city, v_address)
  on conflict (phone) do update set name = excluded.name, city = excluded.city, address = excluded.address, updated_at = now()
  returning id into v_customer;

  insert into public.orders (customer_id, customer_name, phone, city, address, notes, subtotal, delivery_fee, total)
  values (v_customer, v_name, v_phone, v_city, v_address, v_notes, v_subtotal, v_fee, v_subtotal + v_fee)
  returning * into v_order;

  for v_line in select * from jsonb_array_elements(v_lines) loop
    insert into public.order_items (order_id, product_id, product_name, image_url, unit_price, quantity, size, color, line_total)
    values (v_order.id, (v_line->>'product_id')::uuid, v_line->>'product_name', v_line->>'image_url',
            (v_line->>'unit_price')::int, (v_line->>'quantity')::int, v_line->>'size', v_line->>'color', (v_line->>'line_total')::int);
  end loop;

  return jsonb_build_object('number', v_order.number, 'subtotal', v_order.subtotal, 'delivery_fee', v_order.delivery_fee,
                            'total', v_order.total, 'items', v_lines);
end $$;

create or replace function public.send_message(p jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(trim(coalesce(p->>'name', '')), 100);
  v_phone text := nullif(left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  v_email text := nullif(left(lower(trim(coalesce(p->>'email', ''))), 120), '');
  v_subject text := left(trim(coalesce(p->>'subject', '')), 150);
  v_body text := left(trim(coalesce(p->>'body', '')), 3000);
begin
  if length(v_name) < 2 then raise exception 'invalid_name'; end if;
  if v_phone is null and v_email is null then raise exception 'need_contact'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if length(v_body) < 5 then raise exception 'invalid_body'; end if;
  if (select count(*) from public.messages where created_at > now() - interval '10 minutes'
        and ((v_phone is not null and phone = v_phone) or (v_email is not null and email = v_email))) >= 3 then
    raise exception 'too_many_messages';
  end if;
  insert into public.messages (name, phone, email, subject, body) values (v_name, v_phone, v_email, v_subject, v_body);
  return true;
end $$;

-- sales per day for the dashboard (staff with orders access only, through RLS)
create or replace function public.sales_by_day(p_days int default 30)
returns table (day date, orders bigint, revenue bigint)
language sql stable security invoker set search_path = '' as $$
  with days as (
    select generate_series(current_date - (greatest(p_days, 1) - 1), current_date, interval '1 day')::date as day
  )
  select d.day,
         count(o.id) as orders,
         coalesce(sum(o.total), 0)::bigint as revenue
    from days d
    left join public.orders o on o.created_at::date = d.day and o.status <> 'cancelled'
   group by d.day
   order by d.day;
$$;

-- ---------------------------------------------------------------------------
-- admin saves that must happen all at once (run with the caller's rights: RLS applies)
-- ---------------------------------------------------------------------------
-- product + its 1..3 pictures; the first picture is the main one
create or replace function public.save_product(p jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid := nullif(p->>'id', '')::uuid; v_img jsonb; v_i int := 0;
begin
  if v_id is null then
    insert into public.products (name, slug, description, category_id, brand_id, price, sale_price, sale_ends_at, stock, sku,
                                 sizes, colors, is_active, is_featured, is_bestseller)
    values (p->>'name', p->>'slug', coalesce(p->>'description', ''), nullif(p->>'category_id', '')::uuid, nullif(p->>'brand_id', '')::uuid,
            (p->>'price')::int, nullif(p->>'sale_price', '')::int, nullif(p->>'sale_ends_at', '')::timestamptz, coalesce((p->>'stock')::int, 0),
            nullif(trim(coalesce(p->>'sku', '')), ''),
            coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'sizes', '[]'::jsonb)) x), '{}'),
            coalesce(p->'colors', '[]'::jsonb), coalesce((p->>'is_active')::boolean, true),
            coalesce((p->>'is_featured')::boolean, false), coalesce((p->>'is_bestseller')::boolean, false))
    returning id into v_id;
  else
    update public.products set
      name = p->>'name', slug = p->>'slug', description = coalesce(p->>'description', ''),
      category_id = nullif(p->>'category_id', '')::uuid, brand_id = nullif(p->>'brand_id', '')::uuid,
      price = (p->>'price')::int, sale_price = nullif(p->>'sale_price', '')::int, sale_ends_at = nullif(p->>'sale_ends_at', '')::timestamptz,
      stock = coalesce((p->>'stock')::int, 0), sku = nullif(trim(coalesce(p->>'sku', '')), ''),
      sizes = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'sizes', '[]'::jsonb)) x), '{}'),
      colors = coalesce(p->'colors', '[]'::jsonb), is_active = coalesce((p->>'is_active')::boolean, true),
      is_featured = coalesce((p->>'is_featured')::boolean, false), is_bestseller = coalesce((p->>'is_bestseller')::boolean, false)
    where id = v_id;
    if not found then raise exception 'not_found'; end if;
  end if;
  if p ? 'images' then
    if jsonb_array_length(p->'images') > 3 then raise exception 'too_many_images'; end if;
    delete from public.product_images where product_id = v_id;
    for v_img in select * from jsonb_array_elements(p->'images') loop
      insert into public.product_images (product_id, url, path, sort_order, is_primary)
      values (v_id, v_img->>'url', nullif(v_img->>'path', ''), v_i, v_i = 0);
      v_i := v_i + 1;
    end loop;
  end if;
  return v_id;
end $$;

-- the full, ordered list of a page's sections
create or replace function public.save_page_sections(p_page uuid, p_sections jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare v jsonb; v_i int := 0;
begin
  if not exists (select 1 from public.pages where id = p_page) then raise exception 'not_found'; end if;
  delete from public.page_sections where page_id = p_page;
  for v in select * from jsonb_array_elements(coalesce(p_sections, '[]'::jsonb)) loop
    insert into public.page_sections (page_id, type, data, sort_order, is_visible)
    values (p_page, v->>'type', coalesce(v->'data', '{}'::jsonb), v_i, coalesce((v->>'is_visible')::boolean, true));
    v_i := v_i + 1;
  end loop;
  update public.pages set updated_at = now() where id = p_page;
end $$;

-- the full, ordered list of a menu
create or replace function public.save_menu(p_location text, p_items jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare v jsonb; v_i int := 0;
begin
  delete from public.menu_items where location = p_location;
  for v in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    insert into public.menu_items (location, label, link_type, page_id, category_id, url, sort_order, is_visible, open_new_tab)
    values (p_location, v->>'label', v->>'link_type', nullif(v->>'page_id', '')::uuid, nullif(v->>'category_id', '')::uuid,
            nullif(v->>'url', ''), v_i, coalesce((v->>'is_visible')::boolean, true), coalesce((v->>'open_new_tab')::boolean, false));
    v_i := v_i + 1;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- row level security
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_invites enable row level security;
alter table public.setup_key enable row level security;
alter table public.site_settings enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.pages enable row level security;
alter table public.page_sections enable row level security;
alter table public.menu_items enable row level security;
alter table public.banners enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.messages enable row level security;

-- staff
create policy roles_read on public.roles for select to authenticated using (public.is_admin());
create policy roles_write on public.roles for all to authenticated using (public.has_perm('*')) with check (public.has_perm('*'));
create policy admins_read on public.admin_users for select to authenticated using (public.is_admin());
create policy admins_write on public.admin_users for all to authenticated
  using (public.has_perm('users') and (role_id <> 'owner' or public.has_perm('*')))
  with check (public.has_perm('users') and (role_id <> 'owner' or public.has_perm('*')));
create policy invites_all on public.admin_invites for all to authenticated
  using (public.has_perm('users') and (role_id <> 'owner' or public.has_perm('*')))
  with check (public.has_perm('users') and (role_id <> 'owner' or public.has_perm('*')));

-- public content
create policy settings_read on public.site_settings for select using (true);
create policy settings_write on public.site_settings for update to authenticated
  using (public.has_perm('settings') or public.has_perm('footer')) with check (public.has_perm('settings') or public.has_perm('footer'));

create policy categories_read on public.categories for select using (is_active or public.is_admin());
create policy categories_write on public.categories for all to authenticated using (public.has_perm('categories')) with check (public.has_perm('categories'));
create policy brands_read on public.brands for select using (is_active or public.is_admin());
create policy brands_write on public.brands for all to authenticated using (public.has_perm('brands')) with check (public.has_perm('brands'));
create policy products_read on public.products for select using (is_active or public.is_admin());
create policy products_write on public.products for all to authenticated
  using (public.has_perm('products') or public.has_perm('offers')) with check (public.has_perm('products') or public.has_perm('offers'));
create policy images_read on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin())));
create policy images_write on public.product_images for all to authenticated using (public.has_perm('products')) with check (public.has_perm('products'));

create policy pages_read on public.pages for select using (status = 'published' or public.is_admin());
create policy pages_write on public.pages for all to authenticated
  using (public.has_perm('pages') or (kind = 'home' and public.has_perm('home')))
  with check (public.has_perm('pages') or (kind = 'home' and public.has_perm('home')));
create policy sections_read on public.page_sections for select using (
  exists (select 1 from public.pages pg where pg.id = page_id and ((pg.status = 'published' and is_visible) or public.is_admin())));
create policy sections_write on public.page_sections for all to authenticated
  using (exists (select 1 from public.pages pg where pg.id = page_id and (public.has_perm('pages') or (pg.kind = 'home' and public.has_perm('home')))))
  with check (exists (select 1 from public.pages pg where pg.id = page_id and (public.has_perm('pages') or (pg.kind = 'home' and public.has_perm('home')))));

create policy menu_read on public.menu_items for select using (is_visible or public.is_admin());
create policy menu_write on public.menu_items for all to authenticated
  using (public.has_perm('menus') or (location = 'footer' and public.has_perm('footer')))
  with check (public.has_perm('menus') or (location = 'footer' and public.has_perm('footer')));

create policy banners_read on public.banners for select using (
  (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or public.is_admin());
create policy banners_write on public.banners for all to authenticated using (public.has_perm('banners')) with check (public.has_perm('banners'));

-- private: only staff with the right permission (visitors use place_order / send_message)
create policy customers_staff on public.customers for all to authenticated
  using (public.has_perm('customers') or public.has_perm('orders')) with check (public.has_perm('customers') or public.has_perm('orders'));
create policy orders_staff on public.orders for all to authenticated using (public.has_perm('orders')) with check (public.has_perm('orders'));
create policy order_items_staff on public.order_items for all to authenticated using (public.has_perm('orders')) with check (public.has_perm('orders'));
create policy messages_staff on public.messages for all to authenticated using (public.has_perm('messages')) with check (public.has_perm('messages'));

-- privileges (RLS above decides the rows)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.site_settings, public.categories, public.brands, public.products, public.product_images,
  public.pages, public.page_sections, public.menu_items, public.banners, public.catalog_products to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.setup_key from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.catalog_facets(), public.place_order(jsonb), public.send_message(jsonb),
  public.setup_needed(), public.is_admin(), public.has_perm(text), public.admin_permissions() to anon, authenticated;
grant execute on function public.setup_owner(text, text, text, text), public.join_staff(text, text, text, text) to anon, authenticated;
grant execute on function public.update_my_name(text), public.sales_by_day(int), public.save_product(jsonb), public.save_page_sections(uuid, jsonb),
  public.save_menu(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- storage: one public bucket for pictures; only staff upload or delete
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml'])
on conflict (id) do nothing;

-- pictures load through their public URLs; only staff can list the bucket (needed to replace/delete files)
create policy media_staff_read on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_admin());
create policy media_staff_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy media_staff_update on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy media_staff_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
