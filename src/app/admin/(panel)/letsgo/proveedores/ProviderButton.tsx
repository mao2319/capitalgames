"use client";

import { restoreProvider, revokeProvider } from "../../../letsgo-provider-actions";
import { useAdminForm } from "../../../useAdminForm";
import styles from "../../../admin.module.css";

/** Dar de baja o reactivar a un proveedor, con confirmación y mensaje de resultado. */
export function ProviderButton({ provider, revoked, name }: { provider: string; revoked: boolean; name: string }) {
  const { state, pending, onSubmit } = useAdminForm(revoked ? restoreProvider : revokeProvider);
  return (
    <form
      onSubmit={(e) => {
        if (!revoked && !confirm(`¿Dar de baja a ${name}? Dejará de ver y tomar solicitudes de ayuda.`)) { e.preventDefault(); return; }
        onSubmit(e);
      }}
      className={styles.rowActions}
    >
      <input type="hidden" name="provider" value={provider} />
      <button type="submit" className={revoked ? styles.btnGhost : styles.btnDanger} disabled={pending}>
        {pending ? "…" : revoked ? "Reactivar" : "Dar de baja"}
      </button>
      {state.message && <span role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</span>}
    </form>
  );
}
