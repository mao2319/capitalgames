"use client";

import { useEffect, useRef } from "react";
import { ConfirmDelete } from "../../ConfirmDelete";
import { createPost, deletePost, updatePost } from "../../page-actions";
import { slugify, useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type PostRow = {
  id: string; slug: string; title_es: string; title_en: string | null; excerpt_es: string | null; excerpt_en: string | null;
  body_es: string | null; body_en: string | null; tags: string[]; published_at: string | null; status: "draft" | "published";
};

export function PostForm({ post: p, date }: { post?: PostRow; date?: string }) {
  const { state, pending, onSubmit } = useAdminForm(p ? updatePost : createPost);
  const formRef = useRef<HTMLFormElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  useEffect(() => {
    if (!p && state.ok) { formRef.current?.reset(); touched.current = false; }
  }, [p, state]);

  return (
    <div className={styles.foldInner}>
      <form ref={formRef} onSubmit={onSubmit} className={styles.cardForm}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className={styles.grid}>
          <label className={styles.wide}>Título (español)
            <input name="title_es" defaultValue={p?.title_es ?? ""} required maxLength={140}
              onInput={(e) => { if (!p && !touched.current && slugRef.current) slugRef.current.value = slugify(e.currentTarget.value); }} />
          </label>
          <label className={styles.wide}>Título (inglés)<input name="title_en" defaultValue={p?.title_en ?? ""} maxLength={140} /></label>
          {!p && (
            <label className={styles.wide}>Identificador (dirección del artículo)
              <input ref={slugRef} name="slug" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" onInput={() => { touched.current = true; }} />
            </label>
          )}
          <label className={styles.wide}>Resumen (español)<textarea name="excerpt_es" defaultValue={p?.excerpt_es ?? ""} required maxLength={320} rows={3} /></label>
          <label className={styles.wide}>Resumen (inglés)<textarea name="excerpt_en" defaultValue={p?.excerpt_en ?? ""} maxLength={320} rows={3} /></label>
          <label className={styles.wide}>Artículo (español)<textarea name="body_es" defaultValue={p?.body_es ?? ""} required maxLength={40000} rows={16} /></label>
          <label className={styles.wide}>Artículo (inglés)
            <textarea name="body_en" defaultValue={p?.body_en ?? ""} maxLength={40000} rows={10} />
            <span className={styles.smallHint}>Si queda vacío, en inglés se muestra el de español. ## subtítulo, - lista, **negrita**, [texto](https://enlace).</span>
          </label>
          <label>Etiquetas, separadas por comas<input name="tags" defaultValue={p?.tags.join(", ") ?? ""} maxLength={300} /></label>
          <label>Fecha de publicación<input type="date" name="published_at" defaultValue={date ?? ""} /></label>
          <label>Estado
            <select name="status" defaultValue={p?.status ?? "draft"}>
              <option value="draft">Borrador (oculto)</option>
              <option value="published">Publicado</option>
            </select>
          </label>
        </div>
        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : p ? "Guardar" : "Crear artículo"}</button>
          {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
        </footer>
      </form>
      {p && <ConfirmDelete id={p.id} label={p.title_es} action={deletePost} />}
    </div>
  );
}
