"use client";
import { Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/field";
import { Card, EmptyState } from "@/components/ui/misc";
import { LINK_TYPE_LABELS } from "@/lib/links";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { LinkType, MenuItem } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { SortableList } from "./sortable";

type Draft = Omit<MenuItem, "id" | "location" | "sort_order"> & { key: string };

export function MenuEditor({
  location,
  items,
  pages,
  categories,
}: {
  location: "header" | "footer";
  items: MenuItem[];
  pages: { id: string; title: string; status: string; kind: string }[];
  categories: { id: string; name: string }[];
}) {
  const { run, busy } = useAction();
  const toDraft = (list: MenuItem[]): Draft[] =>
    list.map((m) => ({ key: m.id, label: m.label, link_type: m.link_type, page_id: m.page_id, category_id: m.category_id, url: m.url, is_visible: m.is_visible, open_new_tab: m.open_new_tab }));
  const [list, setList] = useState<Draft[]>(toDraft(items));
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setList(toDraft(items));
    setDirty(false);
  }, [items]);

  const patch = (key: string, p: Partial<Draft>) => {
    setList((l) => l.map((x) => (x.key === key ? { ...x, ...p } : x)));
    setDirty(true);
  };
  const problems = list.filter((m) => !m.label.trim() || (m.link_type === "page" && !m.page_id) || (m.link_type === "category" && !m.category_id) || (m.link_type === "url" && !/^(https?:\/\/|\/|mailto:|tel:)/i.test(m.url ?? "")));

  const save = () =>
    run(`save-${location}`, async () =>
      supabaseBrowser().rpc("save_menu", {
        p_location: location,
        p_items: list.map((m) => ({ ...m, label: m.label.trim(), url: m.link_type === "url" ? m.url?.trim() : null })),
      }),
    { success: "تم حفظ القائمة" }).then((ok) => ok && setDirty(false));

  return (
    <Card className="p-5">
      {list.length ? (
        <SortableList
          items={list}
          getId={(m) => m.key}
          onReorder={(n) => {
            setList(n);
            setDirty(true);
          }}
          className="space-y-2"
          render={(m, handle) => {
            const bad = problems.includes(m);
            return (
              <div className={cn("rounded-xl border bg-white p-2.5", bad ? "border-red-300" : "border-line", !m.is_visible && "opacity-60")}>
                <div className="flex flex-wrap items-center gap-2">
                  {handle}
                  <Input value={m.label} onChange={(e) => patch(m.key, { label: e.target.value })} placeholder="النص" className="h-10 w-40 flex-1" aria-label="نص الرابط" />
                  <Select
                    value={m.link_type}
                    onChange={(e) => patch(m.key, { link_type: e.target.value as LinkType })}
                    className="h-10 w-40"
                    aria-label="نوع الرابط"
                  >
                    {(Object.keys(LINK_TYPE_LABELS) as LinkType[]).map((k) => (
                      <option key={k} value={k}>
                        {LINK_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </Select>
                  {m.link_type === "page" && (
                    <Select value={m.page_id ?? ""} onChange={(e) => patch(m.key, { page_id: e.target.value || null })} className="h-10 w-44" aria-label="الصفحة">
                      <option value="">اختر الصفحة</option>
                      {pages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                          {p.status !== "published" ? " (مسودة)" : ""}
                        </option>
                      ))}
                    </Select>
                  )}
                  {m.link_type === "category" && (
                    <Select value={m.category_id ?? ""} onChange={(e) => patch(m.key, { category_id: e.target.value || null })} className="h-10 w-44" aria-label="القسم">
                      <option value="">اختر القسم</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  )}
                  {m.link_type === "url" && (
                    <Input value={m.url ?? ""} onChange={(e) => patch(m.key, { url: e.target.value })} placeholder="https://… أو /products" dir="ltr" className="h-10 w-52 text-right" aria-label="الرابط" />
                  )}
                  <button onClick={() => patch(m.key, { is_visible: !m.is_visible })} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-mist" aria-label={m.is_visible ? "إخفاء" : "إظهار"} title={m.is_visible ? "إخفاء" : "إظهار"}>
                    {m.is_visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                  <button
                    onClick={() => {
                      setList((l) => l.filter((x) => x.key !== m.key));
                      setDirty(true);
                    }}
                    className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"
                    aria-label="حذف"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {m.link_type === "url" && (
                  <Checkbox className="mt-2 mr-10" checked={m.open_new_tab} onChange={(v) => patch(m.key, { open_new_tab: v })} label={<span className="text-xs">فتح في تبويب جديد</span>} />
                )}
                {m.link_type === "categories" && location === "header" && <p className="mt-2 mr-10 text-xs text-zinc-500">يظهر كقائمة منسدلة بكل الأقسام.</p>}
              </div>
            );
          }}
        />
      ) : (
        <EmptyState title="القائمة فارغة" text="أضف روابط لتظهر في الموقع." />
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setList((l) => [...l, { key: crypto.randomUUID(), label: "", link_type: "page", page_id: null, category_id: null, url: null, is_visible: true, open_new_tab: false }]);
            setDirty(true);
          }}
        >
          <Plus /> إضافة رابط
        </Button>
        <div className="flex items-center gap-3">
          {problems.length > 0 && <span className="text-xs text-red-600">أكمل الحقول المظللة قبل الحفظ</span>}
          <Button onClick={save} loading={busy === `save-${location}`} disabled={!dirty || problems.length > 0}>
            {busy !== `save-${location}` && <Save />} حفظ القائمة
          </Button>
        </div>
      </div>
    </Card>
  );
}
