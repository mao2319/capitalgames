"use client";

import { importTolls } from "../../letsgo-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

/** Trae los peajes y tarifas actuales de datos.gov.co y los publica como versión nueva. */
export function TollImport() {
  const { state, pending, onSubmit } = useAdminForm(importTolls);
  return (
    <form
      onSubmit={(e) => {
        if (!confirm("Se reemplazará la lista publicada, incluidos los cambios hechos a mano. ¿Continuar?")) { e.preventDefault(); return; }
        onSubmit(e);
      }}
      className={styles.cardForm}
    >
      <p className={styles.smallHint}>
        Las tarifas suelen cambiar en enero. Este botón descarga las de <b>INVÍAS</b> y <b>ANI</b> desde datos.gov.co y publica la lista nueva.
      </p>
      <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Actualizando…" : "Actualizar desde datos.gov.co"}</button>
      {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
    </form>
  );
}
