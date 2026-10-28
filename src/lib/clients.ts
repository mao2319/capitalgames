import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export const CLIENTS_TAG = "clients";

export type HomeClient = {
  slug: string;
  name: string;
  logo: string | null;
  url: string | null;
  review: { es: string; en: string };
};

/**
 * Clientes publicados con su logo y su reseña, en el orden de /admin/clientes. No hay clientes de respaldo:
 * si no hay ninguno (o la base no responde), la sección «Nuestros clientes» no se muestra.
 */
export async function getClients(): Promise<HomeClient[]> {
  "use cache";
  cacheTag(CLIENTS_TAG);
  cacheLife("hours");
  try {
    const { data, error } = await createPublicClient()
      .from("clients")
      .select("id,name,logo_path,url,review_es,review_en,sort_order")
      .order("sort_order");
    if (error || !data) return [];
    return data
      .filter((c) => (c.review_es ?? "").trim() || (c.review_en ?? "").trim())
      .map((c) => ({
        slug: c.id,
        name: c.name,
        logo: c.logo_path,
        url: c.url,
        review: { es: c.review_es ?? c.review_en ?? "", en: c.review_en ?? c.review_es ?? "" },
      }));
  } catch {
    return [];
  }
}
