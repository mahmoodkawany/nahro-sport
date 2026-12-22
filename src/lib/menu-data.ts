import "server-only";
import { createClient } from "./supabase/server";
import type { MenuItem } from "./types";

export async function loadMenuEditor(location: "header" | "footer") {
  const sb = await createClient();
  const [{ data: items }, { data: pages }, { data: cats }] = await Promise.all([
    sb.from("menu_items").select("*").eq("location", location).order("sort_order"),
    sb.from("pages").select("id, title, status, kind").neq("kind", "home").order("created_at"),
    sb.from("categories").select("id, name").order("sort_order"),
  ]);
  return {
    items: (items as MenuItem[]) ?? [],
    pages: (pages as { id: string; title: string; status: string; kind: string }[]) ?? [],
    categories: (cats as { id: string; name: string }[]) ?? [],
  };
}
