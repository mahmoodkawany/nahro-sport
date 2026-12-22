"use client";
import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { arabicError } from "@/lib/errors";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function ContactForm({ className }: { className?: string }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: "", body: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "اكتب اسمك.";
    if (!form.phone.trim() && !form.email.trim()) e.phone = "اكتب رقم الهاتف أو البريد الإلكتروني.";
    if (form.phone.trim() && form.phone.replace(/\D/g, "").length < 7) e.phone = "رقم الهاتف غير صحيح.";
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = "البريد الإلكتروني غير صحيح.";
    if (form.body.trim().length < 5) e.body = "اكتب رسالتك.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSending(true);
    const { error } = await supabaseBrowser().rpc("send_message", { p: form });
    setSending(false);
    if (error) {
      toast.error(arabicError(error, "تعذّر إرسال الرسالة. حاول مجدداً."));
      return;
    }
    setSent(true);
    setForm({ name: "", phone: "", email: "", subject: "", body: "" });
    toast.success("تم إرسال رسالتك بنجاح");
  };

  if (sent)
    return (
      <div className={cn("flex flex-col items-center rounded-3xl bg-emerald-50 px-6 py-12 text-center", className)}>
        <CheckCircle2 className="size-12 text-emerald-600" />
        <h3 className="mt-4 text-xl font-extrabold">وصلتنا رسالتك</h3>
        <p className="mt-2 text-sm text-zinc-600">شكراً لتواصلك. سيرد عليك فريقنا في أقرب وقت.</p>
        <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
          إرسال رسالة أخرى
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} className={cn("grid gap-4 sm:grid-cols-2", className)} noValidate>
      <Field label="الاسم" error={errors.name} htmlFor="c-name">
        <Input id="c-name" value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
      </Field>
      <Field label="رقم الهاتف" error={errors.phone} htmlFor="c-phone">
        <Input id="c-phone" value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" aria-invalid={!!errors.phone} />
      </Field>
      <Field label="البريد الإلكتروني (اختياري)" error={errors.email} htmlFor="c-email">
        <Input id="c-email" type="email" value={form.email} onChange={set("email")} autoComplete="email" dir="ltr" className="text-right" aria-invalid={!!errors.email} />
      </Field>
      <Field label="الموضوع" htmlFor="c-subject">
        <Input id="c-subject" value={form.subject} onChange={set("subject")} />
      </Field>
      <Field label="الرسالة" error={errors.body} htmlFor="c-body" className="sm:col-span-2">
        <Textarea id="c-body" value={form.body} onChange={set("body")} rows={5} aria-invalid={!!errors.body} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={sending} className="w-full sm:w-auto">
          {!sending && <Send />}
          إرسال الرسالة
        </Button>
      </div>
    </form>
  );
}
