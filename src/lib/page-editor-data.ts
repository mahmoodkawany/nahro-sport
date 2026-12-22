import "server-only";
import { createClient } from "./supabase/server";
import type { Page, PageSection } from "./types";

export async function loadPageForEditor(by: { id: string } | { kind: "home" }) {
  const sb = await createClient();
  let q = sb.from("pages").select("*");
  q = "id" in by ? q.eq("id", by.id) : q.eq("kind", by.kind);
  const { data: page } = await q.maybeSingle();
  if (!page) return null;
  const [{ data: sections }, { data: cats }] = await Promise.all([
    sb.from("page_sections").select("*").eq("page_id", page.id).order("sort_order"),
    sb.from("categories").select("id, name").order("sort_order"),
  ]);
  return { page: page as Page, sections: (sections as PageSection[]) ?? [], categories: (cats as { id: string; name: string }[]) ?? [] };
}
