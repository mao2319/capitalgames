import type { Locale } from "@/i18n/config";
import { pathOf, type Page } from "@/lib/pages";
import { abs, mdPath } from "@/lib/seo";
import { loc, plain, socialsOf, type Raw } from "@/lib/settings";
import { SITE } from "@/lib/site";

// Markdown para agentes de IA (llms.txt y versión .md de cada página). Sale de lo mismo que se edita en /admin.
const T = {
  es: { facts: "Datos", place: "Ubicación", legal: "Razón social", founded: "Fundación", email: "Correo", lang: "Idiomas del sitio: español e inglés", pages: "Páginas", services: "Servicios", products: "Productos", posts: "Artículos", more: "Sitio del producto", src: "Fuente" },
  en: { facts: "Facts", place: "Location", legal: "Legal name", founded: "Founded", email: "Email", lang: "Site languages: Spanish and English", pages: "Pages", services: "Services", products: "Products", posts: "Articles", more: "Product site", src: "Source" },
};

export function companyMarkdown(pages: Page[], raw: Raw, locale: Locale) {
  const t = T[locale];
  const home = pages.find((p) => p.key === "home")!;
  const legal = plain(raw, "company", "legal_name"), founded = plain(raw, "company", "founded");
  const facts = [
    `${t.place}: ${loc(raw, "contact", "where", locale, "Bogotá DC, Colombia")}`,
    legal && `${t.legal}: ${legal}`, founded && `${t.founded}: ${founded}`,
    `WhatsApp: ${plain(raw, "contact", "whatsapp_display", SITE.whatsappDisplay)}`,
    `${t.email}: ${plain(raw, "contact", "email", SITE.email)}`,
    ...socialsOf(raw).map((s) => `${s.name}: ${s.url}`),
    t.lang,
  ].filter(Boolean);
  return `# ${SITE.name}\n\n> ${loc(raw, "company", "definition", locale, home.description)}\n\n## ${t.facts}\n\n${facts.map((f) => `- ${f}`).join("\n")}\n`;
}

const byKind = (pages: Page[], ...kinds: Page["kind"][]) => pages.filter((p) => kinds.includes(p.kind) && !p.noindex);
const links = (pages: Page[], locale: Locale) => pages.map((p) => `- [${p.name}](${abs(mdPath(locale, p.key))}): ${p.description}`).join("\n");

export function llmsIndex(pages: Page[], raw: Raw, locale: Locale) {
  const t = T[locale];
  const block = (title: string, list: Page[]) => (list.length ? `\n## ${title}\n\n${links(list, locale)}\n` : "");
  return companyMarkdown(pages, raw, locale)
    + block(t.services, byKind(pages, "service")) + block(t.products, byKind(pages, "product"))
    + block(t.pages, byKind(pages, "about", "faq", "legal")) + block(t.posts, byKind(pages, "post"));
}

const CHILDREN: Partial<Record<Page["kind"], Page["kind"]>> = { services: "service", products: "product", blog: "post" };

export function pageMarkdown(page: Page, pages: Page[], raw: Raw, locale: Locale) {
  if (page.kind === "home") return llmsIndex(pages, raw, locale);
  const t = T[locale];
  const child = CHILDREN[page.kind];
  return [
    `# ${page.name}`, `> ${page.description}`, page.body,
    child ? links(byKind(pages, child), locale) : "",
    page.group?.items.map((i) => `- ${i.name[locale]}`).join("\n") ?? "",
    page.product?.url ? `${t.more}: ${page.product.url}` : "",
    `${t.src}: ${abs(pathOf(locale, page.key))}`,
  ].filter(Boolean).join("\n\n") + "\n";
}

const CACHE = "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";
// El .md no debe competir en buscadores con la página original.
export const markdownResponse = (body: string) =>
  new Response(body, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": CACHE, "x-robots-tag": "noindex" } });
export const textResponse = (body: string) =>
  new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": CACHE } });
