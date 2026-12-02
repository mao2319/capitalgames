import { cacheLife, cacheTag } from "next/cache";
import { GAMES_SLUG, type HomeProduct } from "@/content/catalog";
import { PAGE_DEFAULTS, type PageText } from "@/content/pages";
import type { Locale } from "@/i18n/config";
import { getPosts, type Post } from "@/lib/posts";
import { getHomeData } from "@/lib/products";
import { getServiceGroups, type ServiceGroup } from "@/lib/services";
import { createPublicClient } from "@/lib/supabase/public";

export const PAGES_TAG = "pages";
/** Cada página guardada en /admin es una fila de site_settings con clave "page:<ruta>". */
export const PAGE_PREFIX = "page:";
export const PAGE_FIELDS = ["title", "description", "body"] as const;

export type PageKind = "home" | "services" | "service" | "products" | "product" | "about" | "faq" | "blog" | "post" | "legal";
export type Page = {
  key: string;
  kind: PageKind;
  /** Nombre visible: el h1 y las migas de pan. */
  name: string;
  title: string;
  description: string;
  body: string;
  noindex: boolean;
  product?: HomeProduct;
  group?: ServiceGroup;
  post?: Post;
};

async function getOverrides(): Promise<Record<string, Record<string, unknown>>> {
  "use cache";
  cacheTag(PAGES_TAG);
  cacheLife("hours");
  try {
    const { data } = await createPublicClient().from("site_settings").select("key,value").like("key", `${PAGE_PREFIX}%`);
    return Object.fromEntries((data ?? []).map((r) => [r.key.slice(PAGE_PREFIX.length), r.value ?? {}]));
  } catch {
    return {};
  }
}

const STATIC: [string, PageKind][] = [
  ["home", "home"], ["servicios", "services"], ["productos", "products"], ["nosotros", "about"],
  ["preguntas-frecuentes", "faq"], ["blog", "blog"], ["privacidad", "legal"], ["terminos", "legal"],
];

/** Grupos de servicio de /admin o, si la base no responde, los del respaldo. */
async function groupsOrFallback(): Promise<ServiceGroup[]> {
  return (await getServiceGroups()) ?? Object.entries(PAGE_DEFAULTS)
    .filter(([k]) => k.startsWith("servicios/"))
    .map(([k, v]) => ({
      slug: k.slice("servicios/".length),
      name: { es: v.es.title, en: v.en.title }, text: { es: v.es.description, en: v.en.description }, items: [],
    }));
}

/** Todas las páginas públicas en un idioma. `all` incluye las que aún no se publican (legales sin texto, blog vacío). */
export async function listPages(locale: Locale, all = false): Promise<Page[]> {
  const [over, groups, { products }, posts] = await Promise.all([getOverrides(), groupsOrFallback(), getHomeData(), getPosts()]);

  const build = (key: string, kind: PageKind, name: string, fallback: PageText, extra: Partial<Page> = {}): Page => {
    const saved = over[key] ?? {};
    const text = (f: (typeof PAGE_FIELDS)[number]) => {
      const v = saved[`${f}_${locale}`];
      return (typeof v === "string" && v.trim()) || PAGE_DEFAULTS[key]?.[locale][f] || fallback[f];
    };
    const body = text("body");
    return {
      key, kind, name, title: text("title"), description: text("description"), body,
      // Una ficha sin contenido propio se puede visitar, pero no se ofrece a los buscadores.
      noindex: saved.noindex === true || ((kind === "product" || kind === "service") && !body),
      ...extra,
    };
  };

  const pages = STATIC.map(([key, kind]) => {
    const d = PAGE_DEFAULTS[key][locale];
    return build(key, kind, d.heading ?? d.title, d);
  }).filter((p) => all || (p.kind === "legal" ? !!p.body : p.kind === "blog" ? posts.length > 0 : true));

  for (const group of groups) {
    const name = group.name[locale];
    pages.push(build(`servicios/${group.slug}`, "service", name, { title: name, description: group.text[locale], body: "" }, { group }));
  }
  for (const product of products) {
    pages.push(build(`productos/${product.slug}`, "product", product.name, { title: product.name, description: product.tagline[locale], body: "" }, { product }));
  }
  for (const post of posts) {
    const name = post.title[locale];
    pages.push({ key: `blog/${post.slug}`, kind: "post", name, title: name, description: post.excerpt[locale], body: post.body[locale], noindex: false, post });
  }
  return pages;
}

export async function getPage(locale: Locale, key: string): Promise<Page | null> {
  return (await listPages(locale)).find((p) => p.key === key) ?? null;
}

export const pathOf = (locale: Locale, key: string) => (key === "home" ? `/${locale}` : `/${locale}/${key}`);
export const isGame = (p: HomeProduct) => p.category.slug === GAMES_SLUG;
