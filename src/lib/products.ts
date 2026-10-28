import { cacheLife, cacheTag } from "next/cache";
import { PRODUCTS, type Product } from "@/content/catalog";
import { createPublicClient } from "@/lib/supabase/public";

export const PRODUCTS_TAG = "products";

type Row = {
  slug: string;
  name: string;
  tagline_es: string | null;
  tagline_en: string | null;
  color: string | null;
  site_url: string | null;
  status: "draft" | "published";
};

/**
 * Productos tal como los editan en /admin: nombre, descripción corta, color y enlace.
 * La forma visual (letra del botón del control, categoría, pantalla de ejemplo) sigue en
 * src/content/catalog.ts. Si la base no responde, se usa ese catálogo como respaldo.
 */
export async function getProducts(): Promise<readonly (Product & { published: boolean })[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  const fallback = PRODUCTS.map((p) => ({ ...p, published: true }));
  try {
    const { data, error } = await createPublicClient()
      .from("products")
      .select("slug,name,tagline_es,tagline_en,color,site_url,status");
    if (error || !data) return fallback;
    const rows = new Map((data as Row[]).map((r) => [r.slug, r]));
    return PRODUCTS.map((p) => {
      const r = rows.get(p.slug);
      // El visitante solo ve filas publicadas: si no aparece, está en borrador (o se borró) y se oculta.
      if (!r) return { ...p, published: false };
      return {
        ...p,
        name: r.name || p.name,
        color: r.color ?? p.color,
        url: r.site_url,
        tagline: { es: r.tagline_es ?? p.tagline.es, en: r.tagline_en ?? p.tagline.en },
        published: r.status === "published",
      };
    });
  } catch {
    return fallback;
  }
}
