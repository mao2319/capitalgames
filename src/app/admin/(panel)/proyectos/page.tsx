import { PROJECT_STATUS } from "@/content/stack";
import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { ImportFromGithub } from "./ImportFromGithub";
import { ProjectForm, type ProjectRow } from "./ProjectForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Proyectos" };

export default async function ProjectsPage() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Proyectos</h1>
        <p className={styles.hint}>Solo un administrador puede ver la información interna de los proyectos.</p>
      </>
    );
  }

  const [projects, products] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("products").select("id,name").order("sort_order"),
  ]);
  if (projects.error || products.error) return <p className={styles.error}>No se pudieron cargar los proyectos.</p>;

  const rows = projects.data as ProjectRow[];
  const defaultAccount = rows.find((p) => p.github_account)?.github_account ?? "";
  const statusLabel = (v: string) => PROJECT_STATUS.find((s) => s.value === v)?.label ?? v;
  const stackSummary = (p: ProjectRow) =>
    [...p.frontend, ...p.backend, ...p.databases].slice(0, 6).join(" · ") || "Sin tecnologías registradas";

  return (
    <>
      <h1>Proyectos</h1>
      <p className={styles.hint}>
        Información interna de cada proyecto que se convierte en producto: estado, tecnologías, repositorio, dominios, usuarios
        y módulos de administración. No se muestra en el sitio y solo la ven los administradores. No guardes aquí contraseñas ni claves.
      </p>

      <div className={styles.cards}>
        <Collapsible title="Importar desde GitHub" summary="Crear los proyectos que existen en una cuenta, sin duplicar los que ya están">
          <ImportFromGithub defaultAccount={defaultAccount} />
        </Collapsible>
        <Collapsible title="+ Nuevo proyecto" summary="Estado, tecnologías, repositorio y dominios">
          <ProjectForm products={products.data} />
        </Collapsible>
      </div>

      <h2>Proyectos ({rows.length})</h2>
      {rows.length === 0 ? (
        <p className={styles.hint}>Todavía no hay proyectos. Crea el primero con «Nuevo proyecto».</p>
      ) : (
        <div className={styles.cards}>
          {rows.map((p) => (
            <Collapsible key={p.id} title={p.name} summary={stackSummary(p)} badge={statusLabel(p.status)} tone={p.status}>
              <ProjectForm project={p} products={products.data} />
            </Collapsible>
          ))}
        </div>
      )}
    </>
  );
}
