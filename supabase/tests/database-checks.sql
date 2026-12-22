\set ON_ERROR_STOP 0
-- note: Supabase blocks DELETE/UPDATE without WHERE for API calls (safeupdate); functions must always filter
insert into public.setup_key values ('KEY-123');
-- visitor
set role anon;
select 'anon settings', store_name from site_settings;
select 'anon orders (expect error)', count(*) from orders;
select 'setup needed', setup_needed();
select 'bad key (expect error)', setup_owner('nope', 'a@b.co', 'password1', 'x');
select 'weak pw (expect error)', setup_owner('KEY-123', 'owner@shop.iq', 'short', 'x');
select 'setup ok', setup_owner('KEY-123', 'Owner@Shop.iq', 'password123', 'المالك');
select 'second setup (expect error)', setup_owner('KEY-123', 'x@y.co', 'password123', 'x');
reset role;
select 'auth user', email, encrypted_password like '$2%' as bcrypt, email_confirmed_at is not null as confirmed from auth.users;
select 'admin', email, role_id from admin_users;
select 'setup key left', count(*) from setup_key;
-- owner session
select set_config('request.jwt.claim.sub', (select user_id::text from admin_users limit 1), false);
set role authenticated;
select 'owner perms', has_perm('orders'), has_perm('*');
insert into admin_invites (email, role_id, display_name, code) values ('sales@shop.iq', 'sales', 'علي', 'ABCD2345');
select 'product', save_product('{"name":"حذاء جري","slug":"run-shoe","price":50000,"sale_price":40000,"stock":3,"sizes":["42","43"],"colors":[{"name":"أسود","hex":"#000000"}],
  "images":[{"url":"https://x/1.webp","path":"p/1.webp"},{"url":"https://x/2.webp","path":"p/2.webp"}]}'::jsonb) is not null;
select 'too many images (expect error)', save_product(jsonb_build_object('id',(select id from products limit 1),'name','حذاء جري','slug','run-shoe','price',50000,'images',
  '[{"url":"a"},{"url":"b"},{"url":"c"},{"url":"d"}]'::jsonb));
select 'images', count(*), bool_or(is_primary) from product_images;
select 'sale above price (expect error)', save_product('{"name":"x","slug":"x","price":1000,"sale_price":2000}'::jsonb);
select 'catalog', name, final_price, on_sale, image_url from catalog_products;
reset role;
-- invited staff joins
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select 'wrong code', join_staff('sales@shop.iq', 'WRONG', 'password123', '');
select 'join ok', join_staff('sales@shop.iq', 'abcd-2345', 'password123', '');
reset role;
select 'staff', email, role_id, display_name from admin_users order by created_at;
-- sales person cannot change products, can read orders
select set_config('request.jwt.claim.sub', (select user_id::text from admin_users where role_id='sales'), false);
set role authenticated;
update products set price = 1;
select 'price unchanged by sales', price from products;
select 'sales cannot make owner (expect error)'; insert into admin_users (user_id, email, role_id) values (gen_random_uuid(), 'z@z.z', 'owner');
reset role;
-- visitor places orders
select set_config('request.jwt.claim.sub', '', false);
update site_settings set delivery_fee = 5000, free_delivery_over = 100000;
set role anon;
select 'order no size (expect error)', place_order(jsonb_build_object('name','زبون','phone','0770 123 4567','city','كركوك','address','حي','items',
  jsonb_build_array(jsonb_build_object('product_id',(select id from products limit 1),'quantity',1))));
select 'order ok', place_order(jsonb_build_object('name','زبون','phone','0770 123 4567','city','كركوك','address','حي الواسطي','items',
  jsonb_build_array(jsonb_build_object('product_id',(select id from products limit 1),'quantity',2,'size','42','color','أسود','price',1))));
select 'too much (expect error)', place_order(jsonb_build_object('name','زبون','phone','07701234567','city','كركوك','address','حي','items',
  jsonb_build_array(jsonb_build_object('product_id',(select id from products limit 1),'quantity',2,'size','42','color','أسود'))));
select 'msg', send_message('{"name":"سارة","phone":"07501112222","subject":"سؤال","body":"هل يتوفر مقاس 44؟"}'::jsonb);
select 'anon messages (expect error)', count(*) from messages;
reset role;
select 'stock now', stock, sold_count from products;
select 'order', number, subtotal, delivery_fee, total, status from orders;
select 'customer', name, phone from customers;
select 'facets', catalog_facets();
select set_config('request.jwt.claim.sub', (select user_id::text from admin_users where role_id='sales'), false);
set role authenticated;
select 'sales sees orders', count(*) from orders;
select 'chart', * from sales_by_day(2);
reset role;
select 'last owner delete (expect error)'; delete from admin_users where role_id = 'owner';
