import { requireStaff } from "@/lib/admin";
import { ProductForm, type ProductRow } from "./ProductForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Productos" };

export default async function ProductsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("products")
    .select("id,slug,name,tagline_es,tagline_en,color,site_url,status,sort_order,categories(name_es)")
    .order("sort_order");

  if (error) return <p className={styles.error}>No se pudieron cargar los productos: {error.message}</p>;

  const rows = (data ?? []) as unknown as (ProductRow & { categories: { name_es: string } | null })[];

  return (
    <>
      <h1>Productos</h1>
      <p className={styles.hint}>
        El <b>enlace</b> es a dónde lleva el botón de cada producto en el sitio. Si lo dejas vacío, el botón abre
        WhatsApp con el nombre del producto. Los cambios se ven en el sitio al guardar.
      </p>
      <div className={styles.cards}>
        {rows.map((p) => (
          <ProductForm key={p.id} product={p} category={p.categories?.name_es ?? ""} />
        ))}
      </div>
    </>
  );
}
