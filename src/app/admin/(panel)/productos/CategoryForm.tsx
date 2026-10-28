"use client";

import { useRef } from "react";
import { createProductCategory } from "../../actions";
import { slugify, useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

/** Crea una categoría nueva dentro de Plataforma 365 (un grupo más en esa sección del inicio). */
export function ProductCategoryForm({ nextOrder }: { nextOrder: number }) {
  const { state, pending, onSubmit } = useAdminForm(createProductCategory);
  const slugRef = useRef<HTMLInputElement>(null);
  const touched = useRef(false);

  return (
    <form onSubmit={onSubmit} className={styles.newForm}>
      <div className={styles.grid}>
        <label>
          Nombre (español)
          <input name="name_es" required maxLength={80}
            onInput={(e) => { if (!touched.current && slugRef.current) slugRef.current.value = slugify(e.currentTarget.value); }} />
        </label>
        <label>
          Nombre (inglés)
          <input name="name_en" required maxLength={80} />
        </label>
        <label>
          Identificador
          <input ref={slugRef} name="slug" required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Solo letras minúsculas, números y guiones" onInput={() => { touched.current = true; }} />
        </label>
        <label>
          Orden
          <input name="sort_order" type="number" min={0} max={9999} defaultValue={nextOrder} />
        </label>
      </div>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Creando…" : "Crear categoría"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
