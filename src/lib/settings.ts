import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { SITE } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

export const SETTINGS_TAG = "settings";

export type CtaButton = { label_es?: string; label_en?: string; url?: string; title_es?: string; title_en?: string };
export type SiteSettings = {
  /** Botones de contacto del inicio (hero y "Hablemos desde Bogotá"). */
  cta: { hero_whatsapp?: CtaButton; contact?: CtaButton };
  /** Enlaces a las redes sociales. */
  social: { instagram?: string; tiktok?: string };
  /** Título y texto de apoyo de la sección "Lo que construimos". */
  services_section: { title_es?: string; title_en?: string; lead_es?: string; lead_en?: string };
};

const EMPTY: SiteSettings = { cta: {}, social: {}, services_section: {} };

/** Ajustes del sitio que se editan en /admin. Lo que falte se resuelve con los valores por defecto. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  try {
    const { data, error } = await createPublicClient()
      .from("site_settings")
      .select("key,value")
      .in("key", ["cta", "social", "services_section"]);
    if (error || !data) return EMPTY;
    const out: SiteSettings = { cta: {}, social: {}, services_section: {} };
    for (const row of data as { key: keyof SiteSettings; value: never }[]) out[row.key] = row.value;
    return out;
  } catch {
    return EMPTY;
  }
}

export type ResolvedButton = { label: string; href: string; external: boolean };

/** Texto y enlace de un botón: lo configurado en /admin y, si está vacío, el valor por defecto. */
export function resolveButton(
  button: CtaButton | undefined,
  locale: Locale,
  defaults: { label: string; href: string },
): ResolvedButton {
  const label = (locale === "es" ? button?.label_es : button?.label_en)?.trim() || defaults.label;
  const href = button?.url?.trim() || defaults.href;
  return { label, href, external: /^https?:\/\//i.test(href) };
}

/** Texto bilingüe de una configuración, con respaldo. */
export const pick = (es: string | undefined, en: string | undefined, locale: Locale, fallback: string) =>
  (locale === "es" ? es : en)?.trim() || fallback;

export type ResolvedSocial = { instagram: { url: string; handle: string }; tiktok: { url: string; handle: string } };

/** "@usuario" a partir de la dirección del perfil (…/usuario o …/@usuario). */
const handleOf = (url: string, fallback: string) => {
  const last = url.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return last ? (last.startsWith("@") ? last : `@${last}`) : fallback;
};

export function resolveSocial(social: SiteSettings["social"]): ResolvedSocial {
  const instagram = social.instagram?.trim() || SITE.instagram;
  const tiktok = social.tiktok?.trim() || SITE.tiktok;
  return {
    instagram: { url: instagram, handle: handleOf(instagram, SITE.handle) },
    tiktok: { url: tiktok, handle: handleOf(tiktok, SITE.handle) },
  };
}
