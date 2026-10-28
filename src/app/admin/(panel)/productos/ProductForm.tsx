"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { updateProduct, type FormState } from "../../actions";
import styles from "../../admin.module.css";

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  tagline_es: string | null;
  tagline_en: string | null;
  color: string | null;
  site_url: string | null;
  status: "draft" | "published";
  sort_order: number;
};

const initial: FormState = { ok: false, message: "" };

export function ProductForm({ product: p, category }: { product: ProductRow; category: string }) {
  const [state, action, pending] = useActionState(updateProduct, initial);
  const id = `p-${p.slug}`;

  // Se envía con onSubmit (y no con action=) para conservar lo escrito si el guardado falla.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className={styles.card} aria-labelledby={id}>
      <input type="hidden" name="id" value={p.id} />
      <header>
        <h2 id={id}>{p.name}</h2>
        <small>{category}</small>
      </header>

      <div className={styles.grid}>
        <label>
          Nombre
          <input name="name" defaultValue={p.name} required maxLength={120} />
        </label>
        <label>
          Enlace del producto
          <input name="site_url" type="url" defaultValue={p.site_url ?? ""} placeholder="https://… (vacío = abrir WhatsApp)" />
        </label>
        <label>
          Descripción corta (español)
          <input name="tagline_es" defaultValue={p.tagline_es ?? ""} maxLength={200} />
        </label>
        <label>
          Descripción corta (inglés)
          <input name="tagline_en" defaultValue={p.tagline_en ?? ""} maxLength={200} />
        </label>
        <label>
          Color
          <input name="color" type="color" defaultValue={p.color ?? "#19B5FF"} />
        </label>
        <label>
          Estado
          <select name="status" defaultValue={p.status}>
            <option value="published">Publicado</option>
            <option value="draft">Borrador (oculto)</option>
          </select>
        </label>
        <label>
          Orden
          <input name="sort_order" type="number" min={0} max={9999} defaultValue={p.sort_order} />
        </label>
      </div>

      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        {state.message && (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>
        )}
        {p.site_url && (
          <a href={p.site_url} target="_blank" rel="noopener noreferrer" className={styles.link}>Probar enlace ↗</a>
        )}
      </footer>
    </form>
  );
}
