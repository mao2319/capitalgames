import { PLATFORM_SLUG } from "@/content/catalog";
import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { ProductCategoryForm } from "./CategoryForm";
import { ProductForm, type CategoryOption, type ProductRow } from "./ProductForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Productos" };

type Category = { id: string; slug: string; name_es: string; parent_id: string | null; sort_order: number };

export default async function ProductsPage() {
  const { supabase } = await requireStaff();
  const [products, categories] = await Promise.all([
    supabase
      .from("products")
      .select("id,slug,name,category_id,tagline_es,tagline_en,color,site_url,screen,banner_desktop,banner_mobile,banner_url,banner_desktop_fit,banner_mobile_fit,status,sort_order")
      .order("sort_order"),
    supabase.from("categories").select("id,slug,name_es,parent_id,sort_order").eq("kind", "product").order("sort_order"),
  ]);

  if (products.error || categories.error) {
    return <p className={styles.error}>No se pudieron cargar los productos.</p>;
  }

  // Solo se ofrecen categorías "hoja": un producto va en Comercio, Gestión, Seguros, Juegos o una categoría nueva,
  // no en el grupo Plataforma 365 en sí.
  const cats = categories.data as Category[];
  const parents = new Set(cats.map((c) => c.parent_id).filter(Boolean));
  const options: CategoryOption[] = cats
    .filter((c) => !parents.has(c.id))
    .map((c) => {
      const parent = cats.find((x) => x.id === c.parent_id);
      return { id: c.id, label: parent ? `${parent.name_es} › ${c.name_es}` : c.name_es };
    });

  const rows = products.data as ProductRow[];
  const nextOrder = rows.reduce((max, r) => Math.max(max, r.sort_order), 0) + 10;
  const platformChildren = cats.filter((c) => c.parent_id && cats.find((x) => x.id === c.parent_id)?.slug === PLATFORM_SLUG);
  const nextCategoryOrder = platformChildren.reduce((max, c) => Math.max(max, c.sort_order), 0) + 10;

  return (
    <>
      <h1>Productos</h1>
      <p className={styles.hint}>
        Lo que cambies aquí se ve en el inicio al guardar. El <b>enlace</b> es a dónde lleva el botón de cada producto; si lo
        dejas vacío, abre WhatsApp con el nombre del producto. Los banners de escritorio y móvil también son un enlace: al
        hacer clic abren el enlace del banner o, si está vacío, el del producto. Los productos de categorías de Plataforma 365
        salen en esa sección, y los de <b>Juegos</b> en la sección del juego (el primero por orden). Qué botón del control
        abre cada producto se configura en <b>Control remoto</b>.
      </p>

      <div className={styles.cards}>
        <Collapsible title="+ Nuevo producto" summary="Crea un producto: aparece en el inicio al guardarlo">
          <ProductForm mode="create" categories={options} nextOrder={nextOrder} />
        </Collapsible>
        <Collapsible title="+ Nueva categoría de Plataforma 365" summary="Un grupo más dentro de esa sección (por ejemplo, Logística)">
          <ProductCategoryForm nextOrder={nextCategoryOrder} />
        </Collapsible>
      </div>

      <h2>Productos ({rows.length})</h2>
      <div className={styles.cards}>
        {rows.map((p) => (
          <Collapsible
            key={p.id}
            title={p.name}
            summary={`${options.find((o) => o.id === p.category_id)?.label ?? "Sin categoría"} · /${p.slug}`}
            badge={p.status === "published" ? "Publicado" : "Borrador"}
          >
            <ProductForm mode="edit" product={p} categories={options} />
          </Collapsible>
        ))}
      </div>
    </>
  );
}
