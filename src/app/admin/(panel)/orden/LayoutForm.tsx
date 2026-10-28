"use client";

import { useState } from "react";
import { SECTION_NAMES, type SectionId } from "@/content/editable";
import { saveLayout } from "../../content-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

/** Orden de las secciones del inicio y cuáles se ven. La portada va siempre primero y el pie al final. */
export function LayoutForm({ initialOrder, initialHidden }: { initialOrder: SectionId[]; initialHidden: SectionId[] }) {
  const [order, setOrder] = useState<SectionId[]>(initialOrder);
  const [hidden, setHidden] = useState<Set<SectionId>>(new Set(initialHidden));
  const { state, pending, onSubmit } = useAdminForm(saveLayout);

  const move = (i: number, d: -1 | 1) =>
    setOrder((o) => { const j = i + d; if (j < 0 || j >= o.length) return o; const c = [...o]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const toggle = (id: SectionId) =>
    setHidden((h) => { const n = new Set(h); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <input type="hidden" name="order" value={JSON.stringify(order)} />
      <input type="hidden" name="hidden" value={JSON.stringify([...hidden])} />

      <ol className={styles.sortList}>
        <li className={styles.sortFixed}><span>Portada (siempre primera)</span></li>
        {order.map((id, i) => (
          <li key={id} className={hidden.has(id) ? styles.sortOff : undefined}>
            <span className={styles.sortName}>{SECTION_NAMES[id]}</span>
            <label className={styles.check}>
              <input type="checkbox" checked={!hidden.has(id)} onChange={() => toggle(id)} />
              <span>Visible</span>
            </label>
            <span className={styles.rowActions}>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${SECTION_NAMES[id]}`}>↑</button>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Bajar ${SECTION_NAMES[id]}`}>↓</button>
            </span>
          </li>
        ))}
        <li className={styles.sortFixed}><span>Pie de página (siempre al final)</span></li>
      </ol>

      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar orden"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
