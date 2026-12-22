import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, getSettings } from "@/lib/data";
import { Sections } from "./sections/render";

export async function systemPageMetadata(kind: "about" | "contact", fallback: string): Promise<Metadata> {
  const page = await getPage({ kind });
  return {
    title: page?.page.seo_title ? { absolute: page.page.seo_title } : (page?.page.title ?? fallback),
    description: page?.page.seo_description ?? undefined,
  };
}

export async function SystemPage({ kind }: { kind: "about" | "contact" }) {
  const [page, settings] = await Promise.all([getPage({ kind }), getSettings()]);
  if (!page) notFound();
  return <Sections sections={page.sections} settings={settings} />;
}
