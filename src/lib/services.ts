import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { createPublicClient } from "@/lib/supabase/public";

export const SERVICES_TAG = "services";

type L = Record<Locale, string>;
export type ServiceGroup = { slug: string; name: L; text: L; items: { slug: string; name: L }[] };

/**
 * Los grupos de "Lo que construimos": categorías de servicio publicadas y, dentro de cada una, sus servicios
 * publicados. Se editan en /admin/servicios. Devuelve null si la base no responde (el inicio usa su texto por defecto).
 */
export async function getServiceGroups(): Promise<ServiceGroup[] | null> {
  "use cache";
  cacheTag(SERVICES_TAG);
  cacheLife("hours");
  try {
    const db = createPublicClient();
    const [cats, services] = await Promise.all([
      db.from("categories").select("id,slug,name_es,name_en,description_es,description_en,sort_order").eq("kind", "service").order("sort_order"),
      db.from("services").select("slug,name_es,name_en,category_id,sort_order").order("sort_order"),
    ]);
    if (cats.error || services.error || !cats.data || !services.data) return null;
    return cats.data
      .map((c) => ({
        slug: c.slug,
        name: { es: c.name_es, en: c.name_en },
        text: { es: c.description_es ?? "", en: c.description_en ?? c.description_es ?? "" },
        items: services.data
          .filter((s) => s.category_id === c.id)
          .map((s) => ({ slug: s.slug, name: { es: s.name_es, en: s.name_en } })),
      }))
      .filter((g) => g.items.length > 0);
  } catch {
    return null;
  }
}
