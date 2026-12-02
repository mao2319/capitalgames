import { plain, type Raw } from "@/lib/settings";

/** Códigos de Google y Bing de /admin. Se valida el formato: van dentro de un script y no admiten nada más. */
export function trackingOf(raw: Raw) {
  const id = (key: string, re: RegExp) => re.exec(plain(raw, "company", key))?.[0].toUpperCase();
  // Acepta el código solo o la etiqueta <meta> completa pegada.
  const code = (key: string) => {
    const v = plain(raw, "company", key);
    const value = /content=["']([^"']+)["']/i.exec(v)?.[1] ?? v;
    return /^[\w-]+$/.test(value) ? value : undefined;
  };
  return {
    gtm: id("gtm_id", /\bGTM-[A-Z0-9]{4,12}\b/i),
    ga: id("ga_id", /\bG-[A-Z0-9]{6,14}\b/i),
    google: code("google_verification"),
    bing: code("bing_verification"),
  };
}
