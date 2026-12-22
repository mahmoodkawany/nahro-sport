"use client";
import { Archive, ArchiveRestore, Mail, MailOpen, Phone, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Card, EmptyState } from "@/components/ui/misc";
import { formatDateTime } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { telLink, whatsappLink } from "@/lib/whatsapp";

export function MessagesInbox({ messages, storeName }: { messages: Message[]; storeName: string }) {
  const { run, busy } = useAction();
  const [openId, setOpenId] = useState<string | null>(messages[0]?.id ?? null);
  const [del, setDel] = useState<Message | null>(null);
  const sb = supabaseBrowser();
  const open = messages.find((m) => m.id === openId) ?? null;

  useEffect(() => {
    if (openId && !messages.some((m) => m.id === openId)) setOpenId(messages[0]?.id ?? null);
  }, [messages, openId]);

  // opening a message marks it as read
  useEffect(() => {
    if (open && !open.is_read) run(`r-${open.id}`, async () => sb.from("messages").update({ is_read: true }).eq("id", open.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  if (!messages.length) return <EmptyState icon={<Mail />} title="لا توجد رسائل" text="تصل هنا رسائل نموذج «تواصل معنا»." className="bg-white" />;

  const wa = open?.phone ? whatsappLink(open.phone, `مرحباً ${open.name}، معك ${storeName} بخصوص رسالتك${open.subject ? `: ${open.subject}` : ""}.`) : null;
  const tel = open?.phone ? telLink(open.phone) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="overflow-hidden lg:col-span-2">
        <ul className="scroll-thin max-h-[70dvh] divide-y divide-line overflow-y-auto">
          {messages.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => setOpenId(m.id)}
                className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-right transition", openId === m.id ? "bg-mist" : "hover:bg-mist/60")}
              >
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", m.is_read ? "bg-transparent" : "bg-accent")} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("truncate text-sm", m.is_read ? "font-medium" : "font-extrabold")}>{m.name}</span>
                    <span className="shrink-0 text-[11px] text-zinc-400">{formatDateTime(m.created_at)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-zinc-500">{m.subject || m.body}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {open && (
        <Card className="p-5 lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">{open.subject || "بدون موضوع"}</h2>
              <p className="mt-1 text-sm text-zinc-500">
                {open.name}
                {open.phone && <> · <span className="num">{open.phone}</span></>}
                {open.email && <> · <span className="num">{open.email}</span></>}
              </p>
              <p className="text-xs text-zinc-400">{formatDateTime(open.created_at)}</p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                title={open.is_read ? "تعليم كغير مقروءة" : "تعليم كمقروءة"}
                aria-label="تغيير حالة القراءة"
                onClick={() => run(`u-${open.id}`, async () => sb.from("messages").update({ is_read: !open.is_read }).eq("id", open.id))}
              >
                {open.is_read ? <Mail /> : <MailOpen />}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                title={open.is_archived ? "إعادة للوارد" : "أرشفة"}
                aria-label="أرشفة"
                onClick={() => run(`a-${open.id}`, async () => sb.from("messages").update({ is_archived: !open.is_archived }).eq("id", open.id), { success: open.is_archived ? "أعيدت الرسالة للوارد" : "تمت الأرشفة" })}
              >
                {open.is_archived ? <ArchiveRestore /> : <Archive />}
              </Button>
              <Button variant="danger-ghost" size="icon-sm" onClick={() => setDel(open)} aria-label="حذف" title="حذف">
                <Trash2 />
              </Button>
            </div>
          </div>
          <p className="mt-5 rounded-2xl bg-mist p-4 text-[15px] leading-8 whitespace-pre-line">{open.body}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {wa && (
              <Button asChild variant="whatsapp">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  الرد عبر واتساب
                </a>
              </Button>
            )}
            {tel && (
              <Button asChild variant="outline">
                <a href={tel}>
                  <Phone /> اتصال
                </a>
              </Button>
            )}
            {open.email && (
              <Button asChild variant="outline">
                <a href={`mailto:${open.email}?subject=${encodeURIComponent(`رد: ${open.subject || storeName}`)}`}>
                  <Mail /> الرد بالبريد
                </a>
              </Button>
            )}
          </div>
        </Card>
      )}
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title="حذف الرسالة"
        text="سيتم حذف الرسالة نهائياً."
        loading={busy === `d-${del?.id}`}
        onConfirm={async () => {
          if (!del) return;
          const ok = await run(`d-${del.id}`, async () => sb.from("messages").delete().eq("id", del.id), { success: "تم حذف الرسالة" });
          if (ok) setDel(null);
        }}
      />
    </div>
  );
}
