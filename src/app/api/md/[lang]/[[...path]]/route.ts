import { hasLocale } from "@/i18n/config";
import { markdownResponse, pageMarkdown } from "@/lib/agents";
import { listPages } from "@/lib/pages";
import { getSiteSettings } from "@/lib/settings";

/** Versión Markdown de cada página: /es/nosotros.md (ver rewrites en next.config.ts). */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string; path?: string[] }> }) {
  const { lang, path } = await params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });
  const key = path?.join("/") ?? "index";
  const [pages, raw] = await Promise.all([listPages(lang), getSiteSettings()]);
  const page = pages.find((p) => p.key === (key === "index" ? "home" : key));
  return page ? markdownResponse(pageMarkdown(page, pages, raw, lang)) : new Response("Not found", { status: 404 });
}
