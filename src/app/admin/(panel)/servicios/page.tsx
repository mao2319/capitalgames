import { requireStaff } from "@/lib/admin";
import { CategoryForm, SectionForm, ServiceForm, type CategoryRow, type Section, type ServiceRow } from "./ServiceForms";
import styles from "../../admin.module.css";

export const metadata = { title: "Lo que construimos" };

export default async function ServicesPage() {
  const { supabase, role } = await requireStaff();
  const [cats, services, settings] = await Promise.all([
    supabase.from("categories").select("id,slug,name_es,name_en,description_es,description_en,sort_order,status").eq("kind", "service").order("sort_order"),
    supabase.from("services").select("id,slug,category_id,name_es,name_en,sort_order,status").order("sort_order"),
    supabase.from("site_settings").select("value").eq("key", "services_section").maybeSingle(),
  ]);
  if (cats.error || services.error) return <p className={styles.error}>No se pudo cargar la sección.</p>;

  const categories = cats.data as CategoryRow[];
  const list = services.data as ServiceRow[];
  const options = categories.map((c) => ({ id: c.id, name: c.name_es }));
  const nextCategory = categories.reduce((m, c) => Math.max(m, c.sort_order), 0) + 10;
  const nextService = list.reduce((m, s) => Math.max(m, s.sort_order), 0) + 10;

  return (
    <>
      <h1>Lo que construimos</h1>
      <p className={styles.hint}>
        Los grupos y servicios de esa sección del inicio. Una categoría solo se muestra si tiene al menos un servicio
        publicado. Los cambios se ven al guardar.
      </p>

      {role === "admin" && (
        <div className={styles.cards}>
          <SectionForm
            section={(settings.data?.value ?? {}) as Section}
            defaults={{ title_es: "Lo que construimos", lead_es: "Tres rutas desde Bogotá: juegos, software a la medida y aplicaciones móviles." }}
          />
        </div>
      )}

      <h2>Categorías</h2>
      <details className={styles.newBox}>
        <summary>+ Nueva categoría</summary>
        <CategoryForm mode="create" nextOrder={nextCategory} />
      </details>
      <div className={styles.cards}>
        {categories.map((c) => <CategoryForm key={c.id} mode="edit" category={c} />)}
      </div>

      <h2>Servicios</h2>
      <details className={styles.newBox}>
        <summary>+ Nuevo servicio</summary>
        <ServiceForm mode="create" categories={options} nextOrder={nextService} />
      </details>
      <div className={styles.cards}>
        {list.map((s) => <ServiceForm key={s.id} mode="edit" service={s} categories={options} />)}
      </div>
    </>
  );
}
