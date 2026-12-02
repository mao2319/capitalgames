import { locales } from "@/i18n/config";
import { companyMarkdown, pageMarkdown, textResponse } from "@/lib/agents";
import { listPages } from "@/lib/pages";
import { getSiteSettings } from "@/lib/settings";

export async function GET() {
  const raw = await getSiteSettings();
  const parts = await Promise.all(locales.map(async (l) => {
    const pages = await listPages(l);
    return [companyMarkdown(pages, raw, l), ...pages.filter((p) => p.kind !== "home" && !p.noindex).map((p) => pageMarkdown(p, pages, raw, l))].join("\n---\n\n");
  }));
  return textResponse(parts.join("\n---\n\n"));
}
