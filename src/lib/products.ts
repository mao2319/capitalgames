import { cacheLife, cacheTag } from "next/cache";
import {
  FALLBACK_PRODUCTS, FALLBACK_SLOTS, GAMES_SLUG, PAD_BUTTONS, PLATFORM_SLUG, SCREEN_TYPES,
  type HomeCategory, type HomeData, type HomeProduct, type PadSlots, type ScreenType,
} from "@/content/catalog";
import { parseFit } from "@/lib/fit";
import { createPublicClient } from "@/lib/supabase/public";

export const PRODUCTS_TAG = "products";

type CategoryRow = { id: string; slug: string; parent_id: string | null; name_es: string; name_en: string; sort_order: number };
type ProductRow = {
  id: string;
  banner_desktop: string | null;
  banner_mobile: string | null;
  banner_url: string | null;
  banner_desktop_fit: unknown;
  banner_mobile_fit: unknown;
  slug: string; name: string; tagline_es: string | null; tagline_en: string | null; color: string | null;
  site_url: string | null; screen: string; category_id: string | null; sort_order: number;
};

const isScreen = (v: string): v is ScreenType => SCREEN_TYPES.some((s) => s.value === v);

/**
 * Lo que muestra el inicio: los productos publicados y a qué botón del control remoto responde cada uno.
 * La lista queda ordenada así: primero los productos asignados a START, A, B, X, Y (en ese orden) y después
 * el resto por el orden de /admin. Esa lista es la que recorren la cruceta y la rotación automática.
 * Si la base no responde, se usa el catálogo de respaldo.
 */
export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  const fallback: HomeData = { products: FALLBACK_PRODUCTS, slots: FALLBACK_SLOTS };
  try {
    const db = createPublicClient();
    const [products, categories, pad] = await Promise.all([
      db.from("products")
        .select("id,slug,name,tagline_es,tagline_en,color,site_url,screen,category_id,banner_desktop,banner_mobile,banner_url,banner_desktop_fit,banner_mobile_fit,sort_order")
        .order("sort_order"),
      db.from("categories").select("id,slug,parent_id,name_es,name_en,sort_order").eq("kind", "product"),
      db.from("pad_buttons").select("button,product_id"),
    ]);
    if (products.error || categories.error || pad.error || !products.data || !categories.data || !pad.data) return fallback;

    const cats = categories.data as CategoryRow[];
    const byId = new Map(cats.map((c) => [c.id, c]));
    const toCategory = (c: CategoryRow | undefined): HomeCategory => ({
      slug: c?.slug ?? "otros",
      parent: c?.parent_id ? (byId.get(c.parent_id)?.slug ?? null) : null,
      name: { es: c?.name_es ?? "Otros", en: c?.name_en ?? "Other" },
      sort: c?.sort_order ?? 999,
    });

    const rows = products.data as ProductRow[];
    const toHome = (p: ProductRow): HomeProduct => ({
      slug: p.slug,
      name: p.name,
      color: p.color ?? "#19B5FF",
      tagline: { es: p.tagline_es ?? "", en: p.tagline_en ?? p.tagline_es ?? "" },
      url: p.site_url,
      screen: isScreen(p.screen) ? p.screen : "store",
      category: toCategory(p.category_id ? byId.get(p.category_id) : undefined),
      bannerDesktop: p.banner_desktop,
      bannerMobile: p.banner_mobile,
      bannerUrl: p.banner_url,
      bannerDesktopFit: parseFit(p.banner_desktop_fit),
      bannerMobileFit: parseFit(p.banner_mobile_fit),
      order: p.sort_order,
    });

    // El visitante solo recibe filas publicadas: un botón cuyo producto está en borrador queda sin asignar.
    const rowById = new Map(rows.map((r) => [r.id, r]));
    const assignedKeys = PAD_BUTTONS.filter((k) => {
      const productId = (pad.data as { button: string; product_id: string | null }[]).find((x) => x.button === k)?.product_id;
      return productId && rowById.has(productId);
    });
    const productIdOf = (k: string) =>
      (pad.data as { button: string; product_id: string | null }[]).find((x) => x.button === k)!.product_id!;

    const sequence: ProductRow[] = assignedKeys.map((k) => rowById.get(productIdOf(k))!);
    const slots: PadSlots = {};
    assignedKeys.forEach((k, i) => { slots[k] = i; });
    for (const r of rows) if (!sequence.includes(r)) sequence.push(r);

    return { products: sequence.map(toHome), slots };
  } catch {
    return fallback;
  }
}

/** Productos de Plataforma 365 agrupados por categoría (Comercio, Gestión, Seguros y las que se creen). */
export function groupPlatform(products: readonly HomeProduct[]) {
  const groups = new Map<string, { category: HomeCategory; items: HomeProduct[] }>();
  for (const p of products) {
    if (p.category.parent !== PLATFORM_SLUG) continue;
    const g = groups.get(p.category.slug) ?? { category: p.category, items: [] };
    g.items.push(p);
    groups.set(p.category.slug, g);
  }
  for (const g of groups.values()) g.items.sort((a, b) => a.order - b.order);
  return [...groups.values()].sort((a, b) => a.category.sort - b.category.sort);
}

/** El juego destacado de la sección "Patria Milagro": el primero de la categoría Juegos. */
export const featuredGame = (products: readonly HomeProduct[]) =>
  products.find((p) => p.category.slug === GAMES_SLUG);
