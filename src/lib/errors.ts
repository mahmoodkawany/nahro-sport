/** Maps database and auth errors to clear Arabic messages for shoppers and staff. */
const known: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/out_of_stock:(.+)/, (m) => `الكمية المطلوبة من «${m[1].trim()}» غير متوفرة حالياً.`],
  [/choose_size:(.+)/, (m) => `اختر المقاس لـ «${m[1].trim()}».`],
  [/choose_color:(.+)/, (m) => `اختر اللون لـ «${m[1].trim()}».`],
  [/product_unavailable/, "أحد المنتجات في السلة لم يعد متوفراً. حدّث السلة وحاول مجدداً."],
  [/orders_closed/, "استقبال الطلبات متوقف مؤقتاً. تواصل معنا عبر واتساب."],
  [/invalid_name/, "اكتب الاسم بشكل صحيح."],
  [/invalid_phone/, "رقم الهاتف غير صحيح."],
  [/invalid_city/, "اكتب المدينة."],
  [/invalid_address/, "اكتب العنوان بشكل أوضح."],
  [/invalid_email/, "البريد الإلكتروني غير صحيح."],
  [/invalid_body/, "اكتب رسالتك (5 أحرف على الأقل)."],
  [/need_contact/, "اكتب رقم الهاتف أو البريد الإلكتروني لنتمكن من الرد."],
  [/empty_cart/, "السلة فارغة."],
  [/invalid_quantity/, "الكمية غير صحيحة."],
  [/too_many_orders/, "أرسلت عدة طلبات خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً."],
  [/too_many_messages/, "أرسلت عدة رسائل خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً."],
  [/too_many_images/, "يمكن إضافة 3 صور كحد أقصى لكل منتج."],
  [/weak_password/, "كلمة المرور يجب أن تكون 8 أحرف على الأقل."],
  [/long_password/, "كلمة المرور طويلة جداً."],
  [/invalid_setup_key/, "رمز الإعداد غير صحيح."],
  [/already_setup/, "تم إعداد لوحة التحكم مسبقاً. سجّل الدخول."],
  [/invalid_invite/, "لا توجد دعوة صالحة لهذا البريد أو انتهت صلاحيتها."],
  [/invite_locked/, "تم إيقاف هذه الدعوة بعد محاولات خاطئة كثيرة. اطلب رمزاً جديداً."],
  [/last_owner/, "يجب أن يبقى مالك واحد فعّال على الأقل."],
  [/products_check|sale_price/, "سعر الخصم يجب أن يكون أقل من السعر الأصلي."],
  [/duplicate key.*slug|_slug_key/, "هذا الرابط مستخدم مسبقاً. اختر رابطاً آخر."],
  [/duplicate key.*sku|_sku_key/, "رمز المنتج (SKU) مستخدم لمنتج آخر."],
  [/duplicate key.*admin_invites_pkey/, "توجد دعوة لهذا البريد مسبقاً."],
  [/pages_one_system_kind/, "هذه الصفحة موجودة مسبقاً."],
  [/violates foreign key/, "لا يمكن الحذف لأن هذا العنصر مرتبط ببيانات أخرى."],
  [/row-level security|permission denied/, "ليست لديك صلاحية لتنفيذ هذا الإجراء."],
  [/Invalid login credentials/i, "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  [/Email not confirmed/i, "الحساب غير مفعّل بعد."],
  [/rate limit|too many requests/i, "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً."],
  [/payload too large|exceeded the maximum allowed size/i, "حجم الصورة كبير جداً (الحد 10 ميغابايت)."],
  [/mime type|invalid_mime/i, "نوع الملف غير مدعوم. استخدم صورة JPG أو PNG أو WEBP."],
  [/requires a WHERE clause/i, "حدث خطأ في الخادم أثناء الحفظ. أبلغ الدعم الفني."],
  [/Failed to fetch|NetworkError|network/i, "تعذّر الاتصال. تحقق من الإنترنت وحاول مجدداً."],
];

export function arabicError(err: unknown, fallback = "حدث خطأ غير متوقع. حاول مجدداً."): string {
  const msg =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : "";
  for (const [re, out] of known) {
    const m = msg.match(re);
    if (m) return typeof out === "function" ? out(m) : out;
  }
  return fallback;
}
