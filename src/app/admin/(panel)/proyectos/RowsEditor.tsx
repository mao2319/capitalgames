"use client";

import { useState } from "react";
import { ROW_LISTS, type RowItem, type RowListKey } from "@/content/stack";
import styles from "../../admin.module.css";

/** Lista de filas editable (dominios, usuarios, módulos, administradores). Viaja como JSON en un campo oculto. */
export function RowsEditor({ name, initial }: { name: RowListKey; initial: RowItem[] }) {
  const def = ROW_LISTS[name];
  const blank = (): RowItem => Object.fromEntries(def.cols.map((c) => [c.key, ""]));
  const [rows, setRows] = useState<RowItem[]>(initial.map((r) => ({ ...blank(), ...r })));
  const set = (i: number, key: string, value: string) => setRows((r) => r.map((x, k) => (k === i ? { ...x, [key]: value } : x)));

  return (
    <div className={styles.rowsField}>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.length === 0 && <p className={styles.hint}>{def.empty}</p>}
      {rows.map((r, i) => (
        <div key={i} className={styles.stepRow}>
          <div className={styles.grid}>
            {def.cols.map((c) => (
              <label key={c.key}>
                {c.label}
                <input
                  value={r[c.key] ?? ""} maxLength={c.max} placeholder={c.placeholder}
                  type={"url" in c && c.url ? "url" : "text"}
                  onChange={(e) => set(i, c.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <div className={styles.rowActions}>
            <button type="button" className={styles.btnGhost} onClick={() => setRows((x) => x.filter((_, k) => k !== i))} aria-label={`Quitar ${r[def.cols[0].key] || "la fila"}`}>Quitar</button>
          </div>
        </div>
      ))}
      <button type="button" className={styles.btnGhost} onClick={() => setRows((r) => [...r, blank()])}>{def.add}</button>
    </div>
  );
}
