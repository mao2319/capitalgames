"use client";

import { savePage } from "../../page-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type PageValues = Record<"es" | "en", { title: string; description: string; body: string }>;

export function PageForm({ pageKey, values, noindex, hasBody, isFaq }: { pageKey: string; values: PageValues; noindex: boolean; hasBody: boolean; isFaq: boolean }) {
  const { state, pending, onSubmit } = useAdminForm(savePage);
  const langs = [["es", "español"], ["en", "inglés"]] as const;
  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <input type="hidden" name="key" value={pageKey} />
      <div className={styles.grid}>
        {langs.map(([l, n]) => (
          <label key={l} className={styles.wide}>Título para buscadores ({n})
            <input name={`title_${l}`} defaultValue={values[l].title} maxLength={120} />
          </label>
        ))}
        {langs.map(([l, n]) => (
          <label key={l} className={styles.wide}>Descripción ({n})
            <textarea name={`description_${l}`} defaultValue={values[l].description} maxLength={320} rows={3} />
          </label>
        ))}
        {hasBody && langs.map(([l, n]) => (
          <label key={l} className={styles.wide}>Texto de la página ({n})
            <textarea name={`body_${l}`} defaultValue={values[l].body} maxLength={20000} rows={14} />
          </label>
        ))}
        {hasBody && (
          <p className={`${styles.smallHint} ${styles.wide}`}>
            {isFaq ? "Cada línea que empieza por ## es una pregunta; lo que sigue es su respuesta. " : "## para un subtítulo. "}
            - para listas, **negrita** y [texto](https://enlace).
          </p>
        )}
        <label className={`${styles.check} ${styles.wide}`}>
          <input type="checkbox" name="noindex" defaultChecked={noindex} />
          <span>Ocultar esta página de los buscadores</span>
        </label>
      </div>
      <p className={styles.smallHint}>Ideal: título de hasta 60 caracteres y descripción de hasta 155. Si borras un campo, vuelve el texto por defecto.</p>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
