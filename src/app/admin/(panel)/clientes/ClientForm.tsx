"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDelete } from "../../ConfirmDelete";
import { ImageField } from "../../ImageField";
import { createClientRecord, deleteClientRecord, updateClientRecord } from "../../client-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type ClientRow = {
  id: string;
  name: string;
  logo_path: string | null;
  review_es: string | null;
  review_en: string | null;
  url: string | null;
  status: "draft" | "published";
  sort_order: number;
};

export function ClientForm(props: { mode: "create"; nextOrder: number } | { mode: "edit"; client: ClientRow }) {
  const creating = props.mode === "create";
  const c = props.mode === "edit" ? props.client : null;
  const { state, pending, onSubmit } = useAdminForm(creating ? createClientRecord : updateClientRecord);
  const formRef = useRef<HTMLFormElement>(null);
  const [draftFolder] = useState(() => crypto.randomUUID());
  const folder = c?.id ?? draftFolder;

  // Tras crear un cliente, el formulario (y su logo) queda limpio para el siguiente.
  useEffect(() => {
    if (creating && state.ok) formRef.current?.reset();
  }, [creating, state]);

  return (
    <div className={styles.foldInner}>
      <form ref={formRef} onSubmit={onSubmit} className={styles.cardForm}>
        {c && <input type="hidden" name="id" value={c.id} />}
        <div className={styles.grid}>
          <label className={styles.wide}>
            Nombre del cliente
            <input name="name" defaultValue={c?.name ?? ""} required maxLength={120} />
          </label>
          <label className={styles.wide}>
            Reseña (español)
            <textarea name="review_es" defaultValue={c?.review_es ?? ""} required maxLength={600} rows={4} />
          </label>
          <label className={styles.wide}>
            Reseña (inglés)
            <textarea name="review_en" defaultValue={c?.review_en ?? ""} maxLength={600} rows={4} />
            <span className={styles.smallHint}>Si la dejas vacía, en inglés se muestra la de español.</span>
          </label>
          <label>
            Página web del cliente (opcional)
            <input name="url" type="url" defaultValue={c?.url ?? ""} placeholder="https://…" maxLength={500} />
          </label>
          <label>
            Estado
            <select name="status" defaultValue={c?.status ?? "published"}>
              <option value="published">Publicado</option>
              <option value="draft">Borrador (oculto)</option>
            </select>
          </label>
          <label>
            Orden
            <input name="sort_order" type="number" min={0} max={9999} defaultValue={c?.sort_order ?? (props.mode === "create" ? props.nextOrder : 0)} />
          </label>
        </div>

        <div className={styles.images} key={state.nonce ?? 0}>
          <ImageField
            name="logo_path" label="Logo del cliente" prefix={`clients/${folder}`} ratio="1 / 1" maxWidth={240}
            initial={c?.logo_path ?? null} hint="Mejor con fondo transparente o blanco. Cuadrado recomendado, 400 × 400 px. PNG, JPG, WebP o AVIF, máx. 5 MB."
          />
        </div>

        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : creating ? "Crear cliente" : "Guardar"}</button>
          {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
        </footer>
      </form>
      {c && <ConfirmDelete id={c.id} label={c.name} action={deleteClientRecord} />}
    </div>
  );
}
