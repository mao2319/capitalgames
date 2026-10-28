"use client";

import { PAD_BUTTONS, type PadKey } from "@/content/catalog";
import { savePad } from "../../site-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type PadProduct = { id: string; name: string; published: boolean };

const BUTTON_LABEL: Record<PadKey, string> = {
  START: "START (botón rojo central)",
  A: "A (derecha)",
  B: "B (abajo)",
  X: "X (arriba)",
  Y: "Y (izquierda)",
};

export function PadForm({ products, assigned }: { products: PadProduct[]; assigned: Record<PadKey, string | null> }) {
  const { state, pending, onSubmit } = useAdminForm(savePad);

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <div className={styles.grid}>
        {PAD_BUTTONS.map((key) => (
          <label key={key}>
            {BUTTON_LABEL[key]}
            <select name={key} defaultValue={assigned[key] ?? ""}>
              <option value="">Sin producto (botón apagado)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.published ? "" : " (borrador)"}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar control"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
