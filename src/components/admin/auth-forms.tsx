"use client";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { arabicError } from "@/lib/errors";
import { supabaseBrowser } from "@/lib/supabase/client";

function Password({ id, value, onChange, autoComplete, error }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        dir="ltr"
        className="pl-11 text-right"
        aria-invalid={!!error}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute top-1/2 left-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-zinc-400 hover:text-ink"
        aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

async function signInAndEnter(email: string, password: string, router: ReturnType<typeof useRouter>) {
  const sb = supabaseBrowser();
  const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw error;
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) {
    await sb.auth.signOut();
    throw new Error("not_staff");
  }
  router.replace("/admin");
  router.refresh();
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("اكتب البريد الإلكتروني وكلمة المرور.");
      return;
    }
    setLoading(true);
    try {
      await signInAndEnter(email, password, router);
      toast.success("أهلاً بك");
    } catch (err) {
      setError((err as Error).message === "not_staff" ? "هذا الحساب غير مفعّل في لوحة التحكم." : arabicError(err, "تعذّر تسجيل الدخول."));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="البريد الإلكتروني" htmlFor="l-email">
        <Input id="l-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" dir="ltr" className="text-right" />
      </Field>
      <Field label="كلمة المرور" htmlFor="l-pass">
        <Password id="l-pass" value={password} onChange={setPassword} autoComplete="current-password" />
      </Field>
      {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        دخول
      </Button>
      <p className="text-center text-xs leading-6 text-zinc-500">
        لديك رمز دعوة أو رمز إعادة تعيين؟{" "}
        <Link href="/admin/join" className="font-bold text-accent hover:underline">
          فعّل حسابك
        </Link>
      </p>
    </form>
  );
}

function usePasswordPair() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const check = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (password.length < 8) e.password = "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
    else if (password !== confirm) e.confirm = "كلمتا المرور غير متطابقتين.";
    return e;
  };
  return { password, setPassword, confirm, setConfirm, check };
}

export function SetupForm() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const pw = usePasswordPair();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = { ...pw.check() };
    if (!key.trim()) er.key = "اكتب رمز الإعداد.";
    if (name.trim().length < 2) er.name = "اكتب اسمك.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) er.email = "البريد الإلكتروني غير صحيح.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    const { error } = await supabaseBrowser().rpc("setup_owner", { p_key: key.trim(), p_email: email.trim(), p_password: pw.password, p_name: name.trim() });
    if (error) {
      toast.error(arabicError(error, "تعذّر إنشاء الحساب."));
      setLoading(false);
      return;
    }
    try {
      await signInAndEnter(email, pw.password, router);
      toast.success("تم إنشاء حساب المالك");
    } catch (err) {
      toast.error(arabicError(err));
      router.replace("/admin/login");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="رمز الإعداد" error={errors.key} hint="يمكنك كتابته بالأحرف الكبيرة أو الصغيرة، مع الشرطات أو بدونها" htmlFor="s-key">
        <Input id="s-key" value={key} onChange={(e) => setKey(e.target.value)} dir="ltr" className="text-right font-mono uppercase" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="NS-XXXX-XXXX-XXXX-XXXX" aria-invalid={!!errors.key} />
      </Field>
      <Field label="الاسم" error={errors.name} htmlFor="s-name">
        <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
      </Field>
      <Field label="البريد الإلكتروني" error={errors.email} htmlFor="s-email">
        <Input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" dir="ltr" className="text-right" aria-invalid={!!errors.email} />
      </Field>
      <Field label="كلمة المرور" error={errors.password} hint="8 أحرف على الأقل" htmlFor="s-pass">
        <Password id="s-pass" value={pw.password} onChange={pw.setPassword} autoComplete="new-password" error={errors.password} />
      </Field>
      <Field label="تأكيد كلمة المرور" error={errors.confirm} htmlFor="s-pass2">
        <Password id="s-pass2" value={pw.confirm} onChange={pw.setConfirm} autoComplete="new-password" error={errors.confirm} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        إنشاء الحساب والدخول
      </Button>
    </form>
  );
}

export function JoinForm({ initialEmail }: { initialEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const pw = usePasswordPair();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = { ...pw.check() };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) er.email = "البريد الإلكتروني غير صحيح.";
    if (code.replace(/[^A-Za-z0-9]/g, "").length < 6) er.code = "اكتب الرمز كما وصلك.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    const { data, error } = await supabaseBrowser().rpc("join_staff", { p_email: email.trim(), p_code: code, p_password: pw.password, p_name: name.trim() });
    if (error || data !== "ok") {
      toast.error(error ? arabicError(error) : "الرمز غير صحيح.");
      setLoading(false);
      return;
    }
    try {
      await signInAndEnter(email, pw.password, router);
      toast.success("تم تفعيل حسابك");
    } catch (err) {
      toast.error(arabicError(err));
      router.replace("/admin/login");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="البريد الإلكتروني" error={errors.email} htmlFor="j-email">
        <Input id="j-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" dir="ltr" className="text-right" aria-invalid={!!errors.email} />
      </Field>
      <Field label="الرمز" error={errors.code} htmlFor="j-code">
        <Input id="j-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} dir="ltr" className="text-right font-mono tracking-widest" autoComplete="one-time-code" aria-invalid={!!errors.code} />
      </Field>
      <Field label="الاسم (اختياري)" htmlFor="j-name">
        <Input id="j-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="كلمة المرور الجديدة" error={errors.password} hint="8 أحرف على الأقل" htmlFor="j-pass">
        <Password id="j-pass" value={pw.password} onChange={pw.setPassword} autoComplete="new-password" error={errors.password} />
      </Field>
      <Field label="تأكيد كلمة المرور" error={errors.confirm} htmlFor="j-pass2">
        <Password id="j-pass2" value={pw.confirm} onChange={pw.setConfirm} autoComplete="new-password" error={errors.confirm} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        تفعيل والدخول
      </Button>
      <p className="text-center text-xs text-zinc-500">
        <Link href="/admin/login" className="font-bold text-accent hover:underline">
          العودة لتسجيل الدخول
        </Link>
      </p>
    </form>
  );
}
