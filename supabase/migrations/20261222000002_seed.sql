-- =============================================================================
-- نهرو سبورت — starting content (everything here is editable from the admin panel)
-- No products, prices, phone numbers or statistics are invented: the shop fills those in.
-- =============================================================================

insert into public.roles (id, name, permissions, is_system) values
  ('owner',   'المالك',         array['*'], true),
  ('manager', 'مدير المتجر',    array['dashboard','products','categories','brands','orders','customers','pages','home','menus',
                                      'footer','banners','offers','messages','settings'], true),
  ('editor',  'محرر المحتوى',   array['dashboard','products','categories','brands','pages','home','menus','footer','banners','offers'], true),
  ('sales',   'المبيعات',        array['dashboard','orders','customers','messages'], true)
on conflict (id) do nothing;

insert into public.site_settings (id, store_name, tagline, logo_url, logo_white_url, footer_about, copyright, seo_title, seo_description, seo_keywords)
values (1, 'نهرو سبورت', 'قوة الأداء تبدأ من اختيارك', '/brand/logo.svg', '/brand/logo-white.svg',
        'نهرو سبورت متجر متخصص بالملابس والأحذية والمعدات الرياضية، نختار منتجاتنا بعناية لتناسب تمرينك وأسلوبك.',
        'جميع الحقوق محفوظة لـ نهرو سبورت',
        'نهرو سبورت | ملابس وأحذية ومعدات رياضية',
        'اكتشف عالم نهرو سبورت، حيث تلتقي الجودة والأداء والتميز في كل خطوة. ملابس رياضية، أحذية، معدات لياقة وكمال أجسام.',
        'نهرو سبورت, ملابس رياضية, أحذية رياضية, معدات لياقة, كمال أجسام, كرة القدم')
on conflict (id) do nothing;

insert into public.categories (name, slug, icon, sort_order) values
  ('الملابس الرياضية',        'sportswear',         'shirt',     1),
  ('الأحذية الرياضية',        'shoes',              'footprints', 2),
  ('معدات اللياقة البدنية',   'fitness-equipment',  'dumbbell',  3),
  ('كمال الأجسام',            'bodybuilding',       'biceps',    4),
  ('كرة القدم',               'football',           'goal',      5),
  ('الإكسسوارات الرياضية',    'accessories',        'watch',     6),
  ('الأجهزة الرياضية',        'sports-devices',     'bike',      7),
  ('مستلزمات التدريب',        'training-supplies',  'timer',     8)
on conflict (slug) do nothing;

-- system pages
insert into public.pages (title, slug, kind, status, seo_title, seo_description, published_at) values
  ('الصفحة الرئيسية', 'home',    'home',    'published', null, null, now()),
  ('من نحن',          'about',   'about',   'published', 'من نحن | نهرو سبورت', 'تعرّف على نهرو سبورت وقصتنا ورؤيتنا.', now()),
  ('تواصل معنا',      'contact', 'contact', 'published', 'تواصل معنا | نهرو سبورت', 'تواصل مع فريق نهرو سبورت عبر الهاتف أو واتساب أو نموذج المراسلة.', now())
on conflict do nothing;

-- home
insert into public.page_sections (page_id, type, data, sort_order)
select p.id, s.type, s.data, s.ord from public.pages p,
(values
  ('hero', jsonb_build_object(
      'eyebrow', 'نهرو سبورت',
      'title', 'قوة الأداء تبدأ من اختيارك',
      'subtitle', 'اكتشف عالم نهرو سبورت، حيث تلتقي الجودة والأداء والتميز في كل خطوة.',
      'primary_label', 'تسوّق الآن', 'primary_url', '/products',
      'secondary_label', 'العروض', 'secondary_url', '/products?sale=1',
      'image_url', null, 'overlay', 55), 1),
  ('categories', jsonb_build_object('title', 'تسوّق حسب القسم', 'subtitle', 'كل ما تحتاجه لتمرينك في مكان واحد', 'limit', 8), 2),
  ('products', jsonb_build_object('title', 'منتجات مميزة', 'subtitle', 'اختيارات فريقنا لك', 'source', 'featured', 'limit', 8,
                                  'link_label', 'عرض الكل', 'link_url', '/products?featured=1'), 3),
  ('banner', jsonb_build_object('mode', 'managed'), 4),
  ('products', jsonb_build_object('title', 'أحدث المنتجات', 'subtitle', 'وصل حديثاً', 'source', 'latest', 'limit', 8,
                                  'link_label', 'عرض الكل', 'link_url', '/products?sort=newest'), 5),
  ('products', jsonb_build_object('title', 'العروض والخصومات', 'subtitle', 'أسعار خاصة لفترة محدودة', 'source', 'sale', 'limit', 8,
                                  'link_label', 'كل العروض', 'link_url', '/products?sale=1'), 6),
  ('features', jsonb_build_object('title', 'لماذا نهرو سبورت؟', 'subtitle', 'نهتم بكل تفصيلة في تجربتك معنا', 'items', jsonb_build_array(
      jsonb_build_object('icon', 'badge-check', 'title', 'جودة المنتجات', 'text', 'منتجات مختارة بعناية من علامات موثوقة.'),
      jsonb_build_object('icon', 'layers', 'title', 'تنوع الخيارات', 'text', 'تشكيلة واسعة من المقاسات والألوان والأقسام.'),
      jsonb_build_object('icon', 'tag', 'title', 'أسعار منافسة', 'text', 'أسعار مدروسة وعروض مستمرة على منتجات مختارة.'),
      jsonb_build_object('icon', 'shopping-bag', 'title', 'تجربة تسوق سهلة', 'text', 'تصفح سريع وطلب بخطوات قليلة أو عبر واتساب.'),
      jsonb_build_object('icon', 'headset', 'title', 'خدمة العملاء', 'text', 'فريقنا جاهز للرد على استفساراتك ومساعدتك في الاختيار.'))), 7)
) as s(type, data, ord)
where p.kind = 'home';

-- about
insert into public.page_sections (page_id, type, data, sort_order)
select p.id, s.type, s.data, s.ord from public.pages p,
(values
  ('hero', jsonb_build_object('title', 'من نحن', 'subtitle', 'نهرو سبورت… شغف بالرياضة والأداء', 'compact', true,
                              'primary_label', '', 'primary_url', '', 'secondary_label', '', 'secondary_url', '', 'image_url', null, 'overlay', 55), 1),
  ('text', jsonb_build_object('title', 'قصتنا', 'body',
     'نهرو سبورت متجر متخصص بالملابس والأحذية والمعدات الرياضية. بدأنا بفكرة بسيطة: أن يجد كل رياضي ما يناسب تمرينه وأسلوبه بجودة يثق بها وسعر مناسب.' || chr(10) || chr(10) ||
     'نختار منتجاتنا بعناية، ونحرص على أن تكون تجربة التسوق معنا سهلة وواضحة من أول زيارة حتى وصول طلبك.'), 2),
  ('features', jsonb_build_object('title', 'ما يميزنا', 'subtitle', '', 'items', jsonb_build_array(
      jsonb_build_object('icon', 'badge-check', 'title', 'جودة نثق بها', 'text', 'نختار كل منتج بعناية قبل عرضه.'),
      jsonb_build_object('icon', 'layers', 'title', 'تشكيلة متكاملة', 'text', 'من الملابس إلى معدات التدريب.'),
      jsonb_build_object('icon', 'headset', 'title', 'خدمة قريبة منك', 'text', 'نجيب عن أسئلتك ونساعدك في الاختيار.'))), 3),
  ('cta', jsonb_build_object('title', 'جاهز لتبدأ؟', 'text', 'تصفح منتجاتنا واختر ما يناسب تمرينك.', 'button_label', 'تسوّق الآن', 'button_url', '/products'), 4)
) as s(type, data, ord)
where p.kind = 'about';

-- contact
insert into public.page_sections (page_id, type, data, sort_order)
select p.id, s.type, s.data, s.ord from public.pages p,
(values
  ('hero', jsonb_build_object('title', 'تواصل معنا', 'subtitle', 'يسعدنا سماع رأيك والإجابة عن استفساراتك', 'compact', true,
                              'primary_label', '', 'primary_url', '', 'secondary_label', '', 'secondary_url', '', 'image_url', null, 'overlay', 55), 1),
  ('contact', jsonb_build_object('title', 'راسلنا', 'subtitle', 'املأ النموذج وسنرد عليك في أقرب وقت', 'show_form', true, 'show_map', true), 2)
) as s(type, data, ord)
where p.kind = 'contact';

-- menus
insert into public.menu_items (location, label, link_type, sort_order) values
  ('header', 'الرئيسية',   'home',       1),
  ('header', 'المنتجات',   'products',   2),
  ('header', 'الأقسام',    'categories', 3),
  ('header', 'العروض',     'offers',     4),
  ('header', 'من نحن',     'about',      5),
  ('header', 'تواصل معنا', 'contact',    6),
  ('footer', 'الرئيسية',   'home',       1),
  ('footer', 'المنتجات',   'products',   2),
  ('footer', 'العروض',     'offers',     3),
  ('footer', 'من نحن',     'about',      4),
  ('footer', 'تواصل معنا', 'contact',    5);
