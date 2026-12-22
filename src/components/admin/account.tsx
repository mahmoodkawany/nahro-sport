"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Badge, Card } from "@/components/ui/misc";
import { arabicError } from "@/lib/errors";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAction } from "@/lib/use-action";

export function AccountForm({ email, name: initialName, role }: { email: string; name: string; role: string }) {
  const { run, busy } = useAction();
  const [name, setName] = useState(initialName);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);

  const changePassword = async () => {
    if (pw.length < 8) return toast.error("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
    if (pw !== pw2) return toast.error("كلمتا المرور غير متطابقتين.");
    setSaving(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    setSaving(false);
    if (error) {
      toast.error(/should be different|same/i.test(error.message) ? "اختر كلمة مرور مختلفة عن الحالية." : arabicError(error, "تعذّر تغيير كلمة المرور."));
      return;
    }
    setPw("");
    setPw2("");
    toast.success("تم تغيير كلمة المرور");
  };

  return (
    <div className="grid max-w-3xl gap-5 md:grid-cols-2">
      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">بياناتي</h2>
        <p className="text-sm">
          <span className="num">{email}</span> <Badge tone="dark">{role}</Badge>
        </p>
        <Field label="الاسم" htmlFor="ac-name">
          <Input id="ac-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Button
          variant="outline"
          disabled={!name.trim() || name === initialName}
          loading={busy === "name"}
          onClick={() => run("name", async () => supabaseBrowser().rpc("update_my_name", { p_name: name.trim() }).then((r) => ({ error: r.error })), { success: "تم حفظ الاسم" })}
        >
          حفظ الاسم
        </Button>
      </Card>
      <Card className="space-y-4 p-5">
        <h2 className="font-extrabold">تغيير كلمة المرور</h2>
        <Field label="كلمة المرور الجديدة" hint="8 أحرف على الأقل" htmlFor="ac-pw">
          <Input id="ac-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" dir="ltr" className="text-right" />
        </Field>
        <Field label="تأكيد كلمة المرور" htmlFor="ac-pw2">
          <Input id="ac-pw2" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" dir="ltr" className="text-right" />
        </Field>
        <Button onClick={changePassword} loading={saving} disabled={!pw || !pw2}>
          تغيير كلمة المرور
        </Button>
      </Card>
    </div>
  );
}
