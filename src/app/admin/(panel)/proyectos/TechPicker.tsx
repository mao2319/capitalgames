"use client";

import { useState } from "react";
import styles from "../../admin.module.css";

/**
 * Selector de varias opciones con etiquetas: se marcan las comunes y se pueden añadir otras escribiéndolas.
 * El valor viaja como JSON en un campo oculto con el nombre dado.
 */
export function TechPicker({ name, label, options, initial }: { name: string; label: string; options: readonly string[]; initial: string[] }) {
  const [selected, setSelected] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  // Las opciones comunes primero y, después, las que se añadieron a mano.
  const all = [...options, ...selected.filter((s) => !options.includes(s))];

  const toggle = (o: string) => setSelected((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]));
  const add = () => {
    const v = draft.trim().slice(0, 40);
    if (v && !selected.includes(v)) setSelected((s) => [...s, v]);
    setDraft("");
  };

  return (
    <fieldset className={styles.techField}>
      <legend>{label}</legend>
      <input type="hidden" name={name} value={JSON.stringify(selected)} />
      <div className={styles.chips}>
        {all.map((o) => (
          <button key={o} type="button" className={`${styles.chip} ${selected.includes(o) ? styles.chipOn : ""}`} aria-pressed={selected.includes(o)} onClick={() => toggle(o)}>
            {o}
          </button>
        ))}
      </div>
      <div className={styles.chipAdd}>
        <input
          value={draft} maxLength={40} placeholder="Otra tecnología…" aria-label={`Añadir otra opción a ${label}`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
        />
        <button type="button" className={styles.btnGhost} onClick={add} disabled={!draft.trim()}>Añadir</button>
      </div>
    </fieldset>
  );
}
