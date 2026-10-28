import { EDITABLE_SECTIONS, type Step } from "@/content/editable";
import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { ContentForm } from "./ContentForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Textos y botones" };

export default async function ContentPage() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Textos y botones</h1>
        <p className={styles.hint}>Solo un administrador puede cambiar los textos y botones del sitio.</p>
      </>
    );
  }

  const { data, error } = await supabase.from("site_settings").select("key,value").in("key", EDITABLE_SECTIONS.map((s) => s.key));
  if (error) return <p className={styles.error}>No se pudieron cargar los textos.</p>;
  const byKey = Object.fromEntries((data ?? []).map((r) => [r.key, (r.value ?? {}) as Record<string, unknown>]));

  return (
    <>
      <h1>Textos y botones</h1>
      <p className={styles.hint}>
        Cada bloque es una sección del inicio: despliégalo para editar sus textos (en español y en inglés), botones y enlaces.
        Si dejas un campo vacío, el sitio usa su texto por defecto. Los cambios se ven al guardar, sin publicar nada nuevo.
        Los grupos y servicios de «Lo que construimos» están en su propio módulo, y los productos en <b>Productos</b>.
      </p>
      <div className={styles.cards}>
        {EDITABLE_SECTIONS.map((def) => (
          <Collapsible key={def.key} title={def.title} summary={def.description}>
            <ContentForm def={def} values={byKey[def.key] ?? {}} steps={def.steps ? ((byKey[def.key]?.steps ?? []) as Step[]) : undefined} />
          </Collapsible>
        ))}
      </div>
    </>
  );
}
