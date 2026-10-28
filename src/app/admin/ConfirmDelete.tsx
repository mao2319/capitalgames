"use client";

import { useState } from "react";
import type { FormState } from "./actions";
import { useAdminForm } from "./useAdminForm";
import styles from "./admin.module.css";

/** Botón "Eliminar" con confirmación en dos pasos (nada se borra con un solo toque). */
export function ConfirmDelete({
  id, label, action,
}: {
  id: string;
  label: string;
  action: (prev: FormState, data: FormData) => Promise<FormState>;
}) {
  const { state, pending, onSubmit } = useAdminForm(action);
  const [confirming, setConfirming] = useState(false);

  return (
    <form onSubmit={onSubmit} className={styles.danger}>
      <input type="hidden" name="id" value={id} />
      {confirming ? (
        <>
          <span>¿Eliminar «{label}»? No se puede deshacer.</span>
          <button type="submit" className={styles.btnDanger} disabled={pending}>{pending ? "Eliminando…" : "Sí, eliminar"}</button>
          <button type="button" className={styles.btnGhost} onClick={() => setConfirming(false)}>Cancelar</button>
        </>
      ) : (
        <button type="button" className={styles.btnGhost} onClick={() => setConfirming(true)}>Eliminar</button>
      )}
      {state.message && !state.ok && <p role="alert" className={styles.error}>{state.message}</p>}
    </form>
  );
}
