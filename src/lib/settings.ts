import { cacheLife, cacheTag } from "next/cache";
import { SECTION_IDS, type SectionId, type Step } from "@/content/editable";
import type { Locale } from "@/i18n/config";
import { SITE } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

export const SETTINGS_TAG = "settings";

const KEYS = ["layout", "nav", "hero", "platform", "game", "process", "clients", "contact", "footer", "social", "services_section"] as const;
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

export type ResolvedSocial = { instagram: { url: string; handle: string }; tiktok: { url: string; handle: string } };

/** "@usuario" a partir de la dirección del perfil (…/usuario o …/@usuario). */
const handleOf = (url: string, fallback: string) => {
  const last = url.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return last ? (last.startsWith("@") ? last : `@${last}`) : fallback;
};

export function resolveSocial(raw: Raw): ResolvedSocial {
  const instagram = plain(raw, "social", "instagram", SITE.instagram);
  const tiktok = plain(raw, "social", "tiktok", SITE.tiktok);
  return {
    instagram: { url: instagram, handle: handleOf(instagram, SITE.handle) },
    tiktok: { url: tiktok, handle: handleOf(tiktok, SITE.handle) },
  };
}
