import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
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
  const state = (s: "draft" | "published") => (s === "published" ? "Publicado" : "Borrador");

  return (
    <>
      <h1>Lo que construimos</h1>
      <p className={styles.hint}>
        Los grupos y servicios de esa sección del inicio. Una categoría solo se muestra si tiene al menos un servicio
        publicado. Los cambios se ven al guardar.
      </p>

      <div className={styles.cards}>
        {role === "admin" && (
          <Collapsible title="Título y texto de la sección" summary="Lo que se lee encima de los grupos">
            <SectionForm
              section={(settings.data?.value ?? {}) as Section}
              defaults={{ title_es: "Lo que construimos", lead_es: "Tres rutas desde Bogotá: juegos, software a la medida y aplicaciones móviles." }}
            />
          </Collapsible>
        )}

        <Collapsible title={`Categorías (${categories.length})`} summary="Los grupos en que se organizan los servicios" defaultOpen>
          <div className={styles.cards}>
            <Collapsible nested title="+ Nueva categoría">
              <CategoryForm mode="create" nextOrder={nextCategory} />
            </Collapsible>
            {categories.map((c) => (
              <Collapsible nested key={c.id} title={c.name_es} summary={`/${c.slug}`} badge={state(c.status)}>
                <CategoryForm mode="edit" category={c} />
              </Collapsible>
            ))}
          </div>
        </Collapsible>

        <Collapsible title={`Servicios (${list.length})`} summary="Cada servicio que se lista dentro de una categoría">
          <div className={styles.cards}>
            <Collapsible nested title="+ Nuevo servicio">
              <ServiceForm mode="create" categories={options} nextOrder={nextService} />
            </Collapsible>
            {list.map((s) => (
              <Collapsible nested key={s.id} title={s.name_es} summary={options.find((o) => o.id === s.category_id)?.name ?? "Sin categoría"} badge={state(s.status)}>
                <ServiceForm mode="edit" service={s} categories={options} />
              </Collapsible>
            ))}
          </div>
        </Collapsible>
      </div>
    </>
  );
}
