"use client";
import { Check, Copy, KeyRound, Plus, RefreshCcw, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Badge, Card } from "@/components/ui/misc";
import { formatDate } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Invite, Role, Staff } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
const pretty = (c: string) => c.replace(/(.{5})(?=.)/g, "$1-");

export function UsersManager({
  staff,
  invites,
  roles,
  me,
  isOwner,
  siteUrl,
}: {
  staff: Staff[];
  invites: Invite[];
  roles: Role[];
  me: string;
  isOwner: boolean;
  siteUrl: string;
}) {
  const { run, busy } = useAction();
  const sb = supabaseBrowser();
  const [inviting, setInviting] = useState(false);
  const [shown, setShown] = useState<Invite | null>(null);
  const [delInvite, setDelInvite] = useState<Invite | null>(null);
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
  const assignable = roles.filter((r) => isOwner || r.id !== "owner");

  const createCode = async (email: string, role_id: string, display_name: string, kind: "invite" | "reset") => {
    const code = makeCode();
    const row = { email: email.trim().toLowerCase(), role_id, display_name, code, kind, attempts: 0, expires_at: new Date(Date.now() + 7 * 864e5).toISOString() };
    const ok = await run(`code-${row.email}`, async () => sb.from("admin_invites").upsert(row), {
      success: kind === "invite" ? "تم إنشاء الدعوة" : "تم إنشاء رمز إعادة التعيين",
    });
    if (ok) setShown({ ...row, created_at: new Date().toISOString() });
    return ok;
  };

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-extrabold">فريق العمل</h2>
          <Button onClick={() => setInviting(true)}>
            <UserPlus /> دعوة عضو
          </Button>
        </div>
        <Card className="divide-y divide-line overflow-hidden">
          {staff.map((s) => {
            const self = s.user_id === me;
            const lockedOwner = s.role_id === "owner" && !isOwner;
            return (
              <div key={s.user_id} className="flex flex-wrap items-center gap-3 p-4">
                <span className="bg-sweep grid size-10 shrink-0 place-items-center rounded-full font-black text-white">{(s.display_name || s.email).charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold">
                    {s.display_name || "—"} {self && <Badge tone="dark">أنت</Badge>}
                  </p>
                  <p className="num truncate text-xs text-zinc-500">{s.email}</p>
                </div>
                <Select
                  value={s.role_id}
                  disabled={self || lockedOwner || busy === `role-${s.user_id}`}
                  onChange={(e) => run(`role-${s.user_id}`, async () => sb.from("admin_users").update({ role_id: e.target.value }).eq("user_id", s.user_id), { success: "تم تغيير الدور" })}
                  className="h-10 w-44"
                  aria-label="الدور"
                >
                  {(lockedOwner ? roles : assignable).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
                <Switch
                  checked={s.is_active}
                  disabled={self || lockedOwner || busy === `act-${s.user_id}`}
                  onChange={(v) => run(`act-${s.user_id}`, async () => sb.from("admin_users").update({ is_active: v }).eq("user_id", s.user_id), { success: v ? "تم تفعيل الحساب" : "تم إيقاف الحساب" })}
                  label={<span className="text-xs">{s.is_active ? "فعّال" : "موقوف"}</span>}
                />
                {!self && !lockedOwner && (
                  <Button variant="outline" size="sm" onClick={() => createCode(s.email, s.role_id, s.display_name, "reset")} loading={busy === `code-${s.email}`}>
                    {busy !== `code-${s.email}` && <KeyRound />} رمز كلمة مرور
                  </Button>
                )}
              </div>
            );
          })}
        </Card>
      </section>

      {invites.length > 0 && (
        <section>
          <h2 className="mb-3 font-extrabold">دعوات ورموز بانتظار الاستخدام</h2>
          <Card className="divide-y divide-line overflow-hidden">
            {invites.map((i) => {
              const expired = Date.parse(i.expires_at) < Date.now();
              return (
                <div key={i.email} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="num truncate font-bold">{i.email}</p>
                    <p className="text-xs text-zinc-500">
                      {i.kind === "invite" ? `دعوة — ${roleName(i.role_id)}` : "إعادة تعيين كلمة المرور"} · {expired ? "منتهية" : `صالحة حتى ${formatDate(i.expires_at)}`}
                      {i.attempts > 0 && ` · ${i.attempts} محاولات خاطئة`}
                    </p>
                  </div>
                  {expired || i.attempts >= 5 ? <Badge tone="red">غير صالحة</Badge> : <Badge tone="amber">بانتظار التفعيل</Badge>}
                  <Button variant="outline" size="sm" onClick={() => setShown(i)}>
                    عرض الرمز
                  </Button>
                  <Button variant="ghost" size="icon-sm" title="رمز جديد" aria-label="رمز جديد" onClick={() => createCode(i.email, i.role_id, i.display_name, i.kind)}>
                    <RefreshCcw />
                  </Button>
                  <Button variant="danger-ghost" size="icon-sm" onClick={() => setDelInvite(i)} aria-label="حذف الدعوة">
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </Card>
        </section>
      )}

      {isOwner && <RolesEditor roles={roles} staff={staff} />}

      {inviting && (
        <InviteDialog
          roles={assignable.filter((r) => r.id !== "owner" || isOwner)}
          existing={staff.map((s) => s.email)}
          onClose={() => setInviting(false)}
          onCreate={async (email, role, name) => {
            const ok = await createCode(email, role, name, "invite");
            if (ok) setInviting(false);
          }}
          busy={busy?.startsWith("code-") ?? false}
        />
      )}
      {shown && <CodeDialog invite={shown} siteUrl={siteUrl} onClose={() => setShown(null)} />}
      <ConfirmDialog
        open={!!delInvite}
        onOpenChange={(v) => !v && setDelInvite(null)}
        title="حذف الدعوة"
        text={`لن يتمكن ${delInvite?.email} من استخدام الرمز.`}
        loading={busy === `di-${delInvite?.email}`}
        onConfirm={async () => {
          if (!delInvite) return;
          const ok = await run(`di-${delInvite.email}`, async () => sb.from("admin_invites").delete().eq("email", delInvite.email), { success: "تم حذف الدعوة" });
          if (ok) setDelInvite(null);
        }}
      />
    </div>
  );
}

function InviteDialog({
  roles,
  existing,
  onClose,
  onCreate,
  busy,
}: {
  roles: Role[];
  existing: string[];
  onClose: () => void;
  onCreate: (email: string, role: string, name: string) => void;
  busy: boolean;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState(roles.find((r) => r.id === "sales")?.id ?? roles[0]?.id ?? "");
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const dup = existing.includes(email.trim().toLowerCase());
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title="دعوة عضو جديد"
      description="يحصل على رمز يستخدمه لإنشاء كلمة المرور الخاصة به."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button onClick={() => onCreate(email, role, name.trim())} loading={busy} disabled={!valid || dup || !role}>
            إنشاء الدعوة
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="البريد الإلكتروني" error={dup ? "هذا البريد عضو في الفريق مسبقاً" : null} htmlFor="in-email">
          <Input id="in-email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" className="text-right" autoFocus />
        </Field>
        <Field label="الاسم" htmlFor="in-name">
          <Input id="in-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="الدور">
          <Select value={role} onChange={(e) => setRole(e.target.value)}>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}

function CodeDialog({ invite, siteUrl, onClose }: { invite: Invite; siteUrl: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const base = siteUrl || (typeof window !== "undefined" ? window.location.origin : "");
  const link = `${base}/admin/join?email=${encodeURIComponent(invite.email)}`;
  const text =
    invite.kind === "invite"
      ? `تمت دعوتك إلى لوحة تحكم المتجر.\nافتح الرابط: ${link}\nالبريد: ${invite.email}\nالرمز: ${pretty(invite.code)}\n(صالح لمدة 7 أيام)`
      : `رمز إعادة تعيين كلمة المرور للوحة تحكم المتجر.\nافتح الرابط: ${link}\nالرمز: ${pretty(invite.code)}\n(صالح لمدة 7 أيام)`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("تم نسخ الرسالة");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذّر النسخ. انسخ الرمز يدوياً.");
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={invite.kind === "invite" ? "رمز الدعوة" : "رمز إعادة تعيين كلمة المرور"}
      description="أرسل هذه المعلومات للشخص بطريقة خاصة (واتساب مثلاً). لا تنشرها."
      footer={
        <Button onClick={copy}>
          {copied ? <Check /> : <Copy />} نسخ الرسالة
        </Button>
      }
    >
      <div className="rounded-2xl bg-mist p-4 text-center">
        <p className="text-xs font-bold text-zinc-500">الرمز</p>
        <p className="mt-1 font-mono text-2xl font-black tracking-widest" dir="ltr">
          {pretty(invite.code)}
        </p>
      </div>
      <p className="mt-4 text-sm leading-7 whitespace-pre-line text-zinc-600">{text}</p>
    </Dialog>
  );
}

function RolesEditor({ roles, staff }: { roles: Role[]; staff: Staff[] }) {
  const { run, busy } = useAction();
  const sb = supabaseBrowser();
  const [draft, setDraft] = useState<Record<string, string[]>>(Object.fromEntries(roles.map((r) => [r.id, r.permissions])));
  const [newName, setNewName] = useState("");
  const [del, setDel] = useState<Role | null>(null);
  const editable = roles.filter((r) => r.id !== "owner");
  const changed = (r: Role) => JSON.stringify([...(draft[r.id] ?? [])].sort()) !== JSON.stringify([...r.permissions].sort());

  return (
    <section>
      <h2 className="mb-1 flex items-center gap-2 font-extrabold">
        <ShieldCheck className="size-5" /> الأدوار والصلاحيات
      </h2>
      <p className="mb-3 text-sm text-zinc-500">المالك يملك كل الصلاحيات دائماً. حدّد ما يستطيع كل دور الوصول إليه.</p>
      <Card className="overflow-hidden">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-mist/70 text-xs font-bold text-zinc-500">
              <tr>
                <th className="px-4 py-3 text-right">الصلاحية</th>
                {editable.map((r) => (
                  <th key={r.id} className="px-3 py-3 text-center">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PERMISSIONS.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.label}</td>
                  {editable.map((r) => (
                    <td key={r.id} className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        className="size-4.5 cursor-pointer accent-[var(--accent)]"
                        checked={(draft[r.id] ?? []).includes(p.id)}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            [r.id]: e.target.checked ? [...(d[r.id] ?? []), p.id] : (d[r.id] ?? []).filter((x) => x !== p.id),
                          }))
                        }
                        aria-label={`${p.label} — ${r.name}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-mist/40">
                <td className="px-4 py-3" />
                {editable.map((r) => (
                  <td key={r.id} className="px-3 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        size="sm"
                        variant={changed(r) ? "default" : "outline"}
                        disabled={!changed(r)}
                        loading={busy === `role-${r.id}`}
                        onClick={() => run(`role-${r.id}`, async () => sb.from("roles").update({ permissions: draft[r.id] ?? [] }).eq("id", r.id), { success: `تم حفظ صلاحيات «${r.name}»` })}
                      >
                        حفظ
                      </Button>
                      {!r.is_system && (
                        <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(r)} aria-label={`حذف دور ${r.name}`}>
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <div className="mt-3 flex max-w-md gap-2">
        <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم دور جديد، مثال: مدير المخزن" />
        <Button
          variant="outline"
          disabled={!newName.trim()}
          loading={busy === "new-role"}
          onClick={async () => {
            const id = `role-${Math.random().toString(36).slice(2, 8)}`;
            const ok = await run("new-role", async () => sb.from("roles").insert({ id, name: newName.trim(), permissions: ["dashboard"] }), { success: "تمت إضافة الدور" });
            if (ok) {
              setDraft((d) => ({ ...d, [id]: ["dashboard"] }));
              setNewName("");
            }
          }}
        >
          {busy !== "new-role" && <Plus />} إضافة دور
        </Button>
      </div>
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف الدور"
        text={
          del && staff.some((s) => s.role_id === del.id)
            ? `لا يمكن حذف «${del.name}» لأن أعضاء في الفريق يستخدمونه. غيّر أدوارهم أولاً.`
            : `سيتم حذف دور «${del?.name}».`
        }
        loading={busy === `dr-${del?.id}`}
        onConfirm={async () => {
          if (!del || staff.some((s) => s.role_id === del.id)) return setDel(null);
          const ok = await run(`dr-${del.id}`, async () => sb.from("roles").delete().eq("id", del.id), { success: "تم حذف الدور" });
          if (ok) setDel(null);
        }}
      />
    </section>
  );
}
