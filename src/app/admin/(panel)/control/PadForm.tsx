"use client";

import { useState } from "react";
import { PAD_BUTTONS, type PadKey, type PadSlots } from "@/content/catalog";
import { Controller } from "@/components/hero/Controller";
import { savePad } from "../../site-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type PadProduct = { id: string; name: string; color: string; published: boolean };

const BUTTON_LABEL: Record<PadKey, string> = {
  START: "START (botón central)",
  A: "A (derecha)",
  B: "B (abajo)",
  X: "X (arriba)",
  Y: "Y (izquierda)",
  L: "L (gatillo izquierdo)",
  R: "R (gatillo derecho)",
  L3: "L3 (palanca izquierda)",
  R3: "R3 (palanca derecha)",
};

export function PadForm({ products, assigned }: { products: PadProduct[]; assigned: Record<PadKey, string | null> }) {
  const { state, pending, onSubmit } = useAdminForm(savePad);
  const [choice, setChoice] = useState(assigned);
  const [current, setCurrent] = useState<number | null>(null);

  // Igual que en el sitio: solo los productos publicados cuentan, en el orden START, A, B, X, Y, L, R, L3, R3.
  const live = new Map(products.filter((p) => p.published).map((p) => [p.id, p]));
  const keys = PAD_BUTTONS.filter((k) => choice[k] && live.has(choice[k]!));
  const shown = keys.map((k) => live.get(choice[k]!)!);
  const slots: PadSlots = {};
  keys.forEach((k, i) => { slots[k] = i; });
  const draftKeys = PAD_BUTTONS.filter((k) => choice[k] && !live.has(choice[k]!));
  const taken = new Set(Object.values(choice).filter(Boolean));

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <section className={styles.padPreview} aria-label="Vista previa del control remoto">
        <Controller
          products={shown} slots={slots} current={current ?? -1} pressed={null} led={null}
          labels={{ prev: "Anterior", next: "Siguiente", group: "Vista previa del control" }}
          onPick={(i) => setCurrent(i)} onStep={(d) => setCurrent((c) => (shown.length ? ((c ?? (d === 1 ? -1 : 0)) + d + shown.length) % shown.length : null))}
        />
        <p className={styles.smallHint}>
          Así se ve el control en el inicio, y se actualiza mientras eliges. Los botones apagados no tienen producto.
          {shown.length > 0 && current !== null && shown[current] ? ` Seleccionado: ${shown[current].name}.` : ""}
          {draftKeys.length > 0 ? ` En borrador, no se muestran: ${draftKeys.join(", ")}.` : ""}
        </p>
      </section>

      <div className={styles.grid}>
        {PAD_BUTTONS.map((key) => (
          <label key={key}>
            {BUTTON_LABEL[key]}
            <select name={key} value={choice[key] ?? ""} onChange={(e) => setChoice((c) => ({ ...c, [key]: e.target.value || null }))}>
              <option value="">Sin producto (botón apagado)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id} disabled={taken.has(p.id) && choice[key] !== p.id}>
                  {p.name}{p.published ? "" : " (borrador)"}{taken.has(p.id) && choice[key] !== p.id ? " — ya está en otro botón" : ""}
                </option>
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
