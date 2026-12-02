import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { listPages, pathOf } from "@/lib/pages";
import { abs } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await Promise.all(locales.map(async (l) => ({ l, pages: await listPages(l) })));
  return all.flatMap(({ l, pages }) =>
    pages.filter((p) => !p.noindex).map((p) => ({
      url: abs(pathOf(l, p.key)),
      ...(p.post ? { lastModified: p.post.updated } : {}),
      alternates: { languages: { ...Object.fromEntries(locales.map((x) => [x, abs(pathOf(x, p.key))])), "x-default": abs(pathOf("es", p.key)) } },
    })),
  );
}
