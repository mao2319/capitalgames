"use client";

import { useEffect, useRef } from "react";
import { PROJECT_STATUS, ROW_LISTS, STACK_KEYS, STACK_LABEL, STACK_OPTIONS, type ProjectStatus, type RowItem, type RowListKey } from "@/content/stack";
import { ConfirmDelete } from "../../ConfirmDelete";
import { createProject, deleteProject, updateProject } from "../../project-actions";
import { useAdminForm } from "../../useAdminForm";
import { Collapsible } from "../../Collapsible";
import type { GithubData } from "@/lib/github";
import { GithubSection, type RepoRef } from "./GithubSection";
import { RowsEditor } from "./RowsEditor";
import { TechPicker } from "./TechPicker";
import styles from "../../admin.module.css";

export type ProjectRow = {
  id: string;
  name: string;
  slug: string;
  product_id: string | null;
  status: ProjectStatus;
  summary: string | null;
  frontend: string[];
  backend: string[];
  databases: string[];
  email_services: string[];
  deploy_platforms: string[];
  github_account: string | null;
  repos: RepoRef[];
  github_data: GithubData | null;
  github_synced_at: string | null;
  production_url: string | null;
  domains: RowItem[];
  db_users: RowItem[];
  admin_modules: RowItem[];
  admins: RowItem[];
  notes: string | null;
};
export type ProductOption = { id: string; name: string };

export function ProjectForm({ project, products }: { project?: ProjectRow; products: ProductOption[] }) {
  const creating = !project;
  const p = project;
  const { state, pending, onSubmit } = useAdminForm(creating ? createProject : updateProject);
  const formRef = useRef<HTMLFormElement>(null);

  // Tras crear un proyecto, el formulario queda limpio para el siguiente.
  useEffect(() => {
    if (creating && state.ok) formRef.current?.reset();
  }, [creating, state]);

  return (
    <div className={styles.foldInner}>
      <form ref={formRef} onSubmit={onSubmit} className={styles.cardForm} key={creating ? (state.nonce ?? 0) : undefined}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className={styles.grid}>
          <label>
            Nombre del proyecto
            <input name="name" defaultValue={p?.name ?? ""} required maxLength={80} />
          </label>
          <label>
            Estado
            <select name="status" defaultValue={p?.status ?? "development"}>
              {PROJECT_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <label className={styles.wide}>
            Descripción interna
            <textarea name="summary" defaultValue={p?.summary ?? ""} maxLength={600} rows={3} />
          </label>
          <label>
            Producto del sitio
            <select name="product_id" defaultValue={p?.product_id ?? ""}>
              <option value="">Sin producto asociado</option>
              {products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label>
            Dirección en producción
            <input name="production_url" type="url" defaultValue={p?.production_url ?? ""} placeholder="https://…" maxLength={300} />
          </label>
        </div>

        <Collapsible title="Tecnologías" summary="Frontend, backend, base de datos, correos y deploy" nested>
          {STACK_KEYS.map((k) => (
            <TechPicker key={k} name={k} label={STACK_LABEL[k]} options={STACK_OPTIONS[k]} initial={p?.[k] ?? []} />
          ))}
        </Collapsible>

        <Collapsible title="Código" summary={`${(p?.repos ?? []).length} repositorio${(p?.repos ?? []).length === 1 ? "" : "s"} · conexión con GitHub`} nested>
          <GithubSection
            projectId={p?.id} initialAccount={p?.github_account ?? ""} initialRepos={p?.repos ?? []}
            initialData={p?.github_data ?? null} initialSyncedAt={p?.github_synced_at ?? null}
          />
        </Collapsible>

        {(Object.keys(ROW_LISTS) as RowListKey[]).map((k) => (
          <Collapsible
            key={k} nested title={ROW_LISTS[k].title}
            summary={`${(p?.[k] ?? []).length} registrado${(p?.[k] ?? []).length === 1 ? "" : "s"}`}
          >
            <RowsEditor name={k} initial={p?.[k] ?? []} />
          </Collapsible>
        ))}

        <div className={styles.grid}>
          <label className={styles.wide}>
            Notas internas
            <textarea name="notes" defaultValue={p?.notes ?? ""} maxLength={4000} rows={4} />
            <span className={styles.smallHint}>Aquí no pongas contraseñas ni claves: usa el gestor de contraseñas del equipo.</span>
          </label>
        </div>

        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : creating ? "Crear proyecto" : "Guardar"}</button>
          {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
        </footer>
      </form>
      {p && <ConfirmDelete id={p.id} label={p.name} action={deleteProject} />}
    </div>
  );
}
