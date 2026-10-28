"use client";

import { useEffect, useRef } from "react";
import { ConfirmDelete } from "../../ConfirmDelete";
import { saveServicesSection } from "../../site-actions";
import {
  createService, createServiceCategory, deleteService, deleteServiceCategory, updateService, updateServiceCategory,
} from "../../service-actions";
import { slugify, useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type CategoryRow = {
  id: string; slug: string; name_es: string; name_en: string;
  description_es: string | null; description_en: string | null; sort_order: number; status: "draft" | "published";
};
export type ServiceRow = {
  id: string; slug: string; category_id: string | null; name_es: string; name_en: string;
  sort_order: number; status: "draft" | "published";
};
export type Section = { title_es?: string; title_en?: string; lead_es?: string; lead_en?: string };

function Status({ state }: { state: { ok: boolean; message: string } }) {
  return state.message ? <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p> : null;
}

const StatusSelect = ({ value }: { value: string }) => (
  <label>
    Estado
    <select name="status" defaultValue={value}>
      <option value="published">Publicado</option>
      <option value="draft">Borrador (oculto)</option>
    </select>
  </label>
);

// ---------------------------------------------------------------- título y texto de la sección
export function SectionForm({ section, defaults }: { section: Section; defaults: { title_es: string; lead_es: string } }) {
  const { state, pending, onSubmit } = useAdminForm(saveServicesSection);
  return (
    <form onSubmit={onSubmit} className={styles.card}>
      <h2>Título de la sección</h2>
      <div className={styles.grid}>
        <label>Título (español)<input name="title_es" defaultValue={section.title_es ?? ""} placeholder={defaults.title_es} maxLength={80} /></label>
        <label>Título (inglés)<input name="title_en" defaultValue={section.title_en ?? ""} placeholder="What we build" maxLength={80} /></label>
        <label>Texto de apoyo (español)<input name="lead_es" defaultValue={section.lead_es ?? ""} placeholder={defaults.lead_es} maxLength={240} /></label>
        <label>Texto de apoyo (inglés)<input name="lead_en" defaultValue={section.lead_en ?? ""} maxLength={240} /></label>
      </div>
      <p className={styles.smallHint}>Si dejas un campo vacío, el sitio usa el texto por defecto.</p>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <Status state={state} />
      </footer>
    </form>
  );
}

// ---------------------------------------------------------------- categorías
export function CategoryForm(props: { mode: "create"; nextOrder: number } | { mode: "edit"; category: CategoryRow }) {
  const creating = props.mode === "create";
  const c = props.mode === "edit" ? props.category : null;
  const { state, pending, onSubmit } = useAdminForm(creating ? createServiceCategory : updateServiceCategory);
  const formRef = useRef<HTMLFormElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const touched = useRef(false);

  useEffect(() => {
    if (creating && state.ok) { formRef.current?.reset(); touched.current = false; }
  }, [creating, state]);

  return (
    <div className={creating ? undefined : styles.card}>
      <form ref={formRef} onSubmit={onSubmit} className={creating ? styles.newForm : styles.cardForm}>
        {c && <input type="hidden" name="id" value={c.id} />}
        {c && <header><h2>{c.name_es}</h2><small>/{c.slug}</small></header>}
        <div className={styles.grid}>
          <label>
            Nombre (español)
            <input name="name_es" defaultValue={c?.name_es ?? ""} required maxLength={80}
              onInput={(e) => { if (creating && !touched.current && slugRef.current) slugRef.current.value = slugify(e.currentTarget.value); }} />
          </label>
          <label>Nombre (inglés)<input name="name_en" defaultValue={c?.name_en ?? ""} required maxLength={80} /></label>
          {creating && (
            <label>
              Identificador
              <input ref={slugRef} name="slug" required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Solo letras minúsculas, números y guiones" onInput={() => { touched.current = true; }} />
            </label>
          )}
          <label>Descripción (español)<input name="description_es" defaultValue={c?.description_es ?? ""} maxLength={300} /></label>
          <label>Descripción (inglés)<input name="description_en" defaultValue={c?.description_en ?? ""} maxLength={300} /></label>
          <StatusSelect value={c?.status ?? "published"} />
          <label>Orden<input name="sort_order" type="number" min={0} max={9999} defaultValue={c?.sort_order ?? (props.mode === "create" ? props.nextOrder : 0)} /></label>
        </div>
        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : creating ? "Crear categoría" : "Guardar"}</button>
          <Status state={state} />
        </footer>
      </form>
      {c && <ConfirmDelete id={c.id} label={c.name_es} action={deleteServiceCategory} />}
    </div>
  );
}

// ---------------------------------------------------------------- servicios
export function ServiceForm(
  props:
    | { mode: "create"; categories: { id: string; name: string }[]; nextOrder: number }
    | { mode: "edit"; service: ServiceRow; categories: { id: string; name: string }[] },
) {
  const creating = props.mode === "create";
  const s = props.mode === "edit" ? props.service : null;
  const { state, pending, onSubmit } = useAdminForm(creating ? createService : updateService);
  const formRef = useRef<HTMLFormElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const touched = useRef(false);

  useEffect(() => {
    if (creating && state.ok) { formRef.current?.reset(); touched.current = false; }
  }, [creating, state]);

  return (
    <div className={creating ? undefined : styles.card}>
      <form ref={formRef} onSubmit={onSubmit} className={creating ? styles.newForm : styles.cardForm}>
        {s && <input type="hidden" name="id" value={s.id} />}
        {s && <header><h2>{s.name_es}</h2><small>/{s.slug}</small></header>}
        <div className={styles.grid}>
          <label>
            Nombre (español)
            <input name="name_es" defaultValue={s?.name_es ?? ""} required maxLength={120}
              onInput={(e) => { if (creating && !touched.current && slugRef.current) slugRef.current.value = slugify(e.currentTarget.value); }} />
          </label>
          <label>Nombre (inglés)<input name="name_en" defaultValue={s?.name_en ?? ""} required maxLength={120} /></label>
          {creating && (
            <label>
              Identificador
              <input ref={slugRef} name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Solo letras minúsculas, números y guiones" onInput={() => { touched.current = true; }} />
            </label>
          )}
          <label>
            Categoría
            <select name="category_id" defaultValue={s?.category_id ?? ""} required>
              <option value="" disabled>Elige una categoría…</option>
              {props.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <StatusSelect value={s?.status ?? "published"} />
          <label>Orden<input name="sort_order" type="number" min={0} max={9999} defaultValue={s?.sort_order ?? (props.mode === "create" ? props.nextOrder : 0)} /></label>
        </div>
        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : creating ? "Crear servicio" : "Guardar"}</button>
          <Status state={state} />
        </footer>
      </form>
      {s && <ConfirmDelete id={s.id} label={s.name_es} action={deleteService} />}
    </div>
  );
}
