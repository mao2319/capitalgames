import { cacheLife, cacheTag } from "next/cache";
import { SECTION_IDS, type SectionId, type SocialItem, type Step } from "@/content/editable";
import type { Locale } from "@/i18n/config";
import { SITE } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

export const SETTINGS_TAG = "settings";

const KEYS = ["layout", "nav", "hero", "platform", "game", "process", "clients", "contact", "footer", "social", "services_section", "company"] as const;
export type SettingKey = (typeof KEYS)[number];
/** Contenido editable en /admin: una entrada por sección (jsonb de site_settings). */
export type Raw = Partial<Record<SettingKey, Record<string, unknown>>>;

/** Todos los textos y ajustes del inicio que se editan en /admin. Lo que falte se resuelve con valores por defecto. */
export async function getSiteSettings(): Promise<Raw> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  try {
    const { data, error } = await createPublicClient().from("site_settings").select("key,value").in("key", [...KEYS]);
    if (error || !data) return {};
    const out: Raw = {};
    for (const row of data as { key: SettingKey; value: Record<string, unknown> }[]) out[row.key] = row.value;
    return out;
  } catch {
    return {};
  }
}

const asText = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Un valor sin idioma (enlaces, números, rutas). */
export const plain = (raw: Raw, section: SettingKey, key: string, fallback = "") =>
  asText(raw[section]?.[key]) || fallback;

/** Un texto bilingüe: <key>_es o <key>_en según el idioma, con respaldo. */
export const loc = (raw: Raw, section: SettingKey, key: string, locale: Locale, fallback = "") =>
  asText(raw[section]?.[`${key}_${locale}`]) || fallback;

export type ResolvedButton = { label: string; href: string; external: boolean };

/** Botón con texto bilingüe y enlace: lo configurado o, si está vacío, el valor por defecto. */
export function button(
  raw: Raw, section: SettingKey, labelKey: string, urlKey: string, locale: Locale,
  defaults: { label: string; href: string },
): ResolvedButton {
  const href = plain(raw, section, urlKey, defaults.href);
  return { label: loc(raw, section, labelKey, locale, defaults.label), href, external: /^https?:\/\//i.test(href) };
}

/** Orden y visibilidad de las secciones. Lo desconocido se ignora y lo que falte se añade al final. */
export function layoutOf(raw: Raw): { order: SectionId[]; hidden: Set<SectionId> } {
  const saved = Array.isArray(raw.layout?.order) ? (raw.layout!.order as unknown[]) : [];
  const order = saved.filter((id): id is SectionId => SECTION_IDS.includes(id as SectionId));
  for (const id of SECTION_IDS) if (!order.includes(id)) order.push(id);
  const hiddenRaw = Array.isArray(raw.layout?.hidden) ? (raw.layout!.hidden as unknown[]) : [];
  return { order: [...new Set(order)], hidden: new Set(hiddenRaw.filter((id): id is SectionId => SECTION_IDS.includes(id as SectionId))) };
}

/** Pasos de "De tu idea al lanzamiento": los de /admin o, si no hay, los del diccionario. */
export function stepsOf(raw: Raw, locale: Locale, fallback: { title: string; text: string }[]) {
  const saved = raw.process?.steps;
  if (Array.isArray(saved) && saved.length) {
    return (saved as Partial<Step>[]).map((s) => ({
      title: (locale === "es" ? s.title_es : s.title_en) || s.title_es || "",
      text: (locale === "es" ? s.text_es : s.text_en) || s.text_es || "",
    }));
  }
  return fallback;
}

export type SocialLink = { name: string; url: string; handle: string };

/** "@usuario" a partir de la dirección del perfil (…/usuario o …/@usuario). */
const handleOf = (url: string, fallback: string) => {
  const last = url.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return last ? (last.startsWith("@") ? last : `@${last}`) : fallback;
};

/**
 * Redes sociales para el pie y la sección de contacto: la lista de /admin > Redes sociales o, si nunca se
 * guardó una, Instagram y TikTok por defecto. Se descartan las entradas sin nombre o con una dirección que no sea https.
 */
export function socialsOf(raw: Raw): SocialLink[] {
  const saved = raw.social?.items;
  // Una lista guardada (aunque esté vacía) manda: así se pueden quitar todas las redes.
  if (Array.isArray(saved)) {
    return (saved as Partial<SocialItem>[])
      .map((i) => ({ name: asText(i?.name), url: asText(i?.url) }))
      .filter((i) => i.name && /^https?:\/\//i.test(i.url))
      .map((i) => ({ ...i, handle: handleOf(i.url, i.name) }));
  }
  return [
    { name: "Instagram", url: SITE.instagram, handle: handleOf(SITE.instagram, SITE.handle) },
    { name: "TikTok", url: SITE.tiktok, handle: handleOf(SITE.tiktok, SITE.handle) },
  ];
}
