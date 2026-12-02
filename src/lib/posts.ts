import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { createPublicClient } from "@/lib/supabase/public";

export const POSTS_TAG = "posts";
type L = Record<Locale, string>;
export type Post = { slug: string; title: L; excerpt: L; body: L; date: string | null; updated: string; tags: string[] };

/** Artículos publicados (RLS oculta borradores y fechas futuras), del más nuevo al más viejo. */
export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  try {
    const { data, error } = await createPublicClient()
      .from("posts")
      .select("slug,title_es,title_en,excerpt_es,excerpt_en,body_es,body_en,published_at,updated_at,tags")
      .order("published_at", { ascending: false, nullsFirst: false });
    if (error || !data) return [];
    const two = (es: string | null, en: string | null): L => ({ es: es ?? "", en: en || es || "" });
    return data.map((p) => ({
      slug: p.slug, title: two(p.title_es, p.title_en), excerpt: two(p.excerpt_es, p.excerpt_en), body: two(p.body_es, p.body_en),
      date: p.published_at, updated: p.updated_at, tags: p.tags ?? [],
    }));
  } catch {
    return [];
  }
}
