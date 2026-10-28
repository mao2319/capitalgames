"use client";

import { useState } from "react";
import { MAX_STEPS, type EditableSection, type Field, type Step } from "@/content/editable";
import { ImageField } from "../../ImageField";
import { saveContent } from "../../content-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

type Values = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v : "");

function Input({ field, name, value, label }: { field: Field; name: string; value: string; label: string }) {
  if (field.kind === "textarea") {
    return <label className={styles.wide}>{label}<textarea name={name} defaultValue={value} maxLength={field.max} rows={3} /></label>;
  }
  return (
    <label>
      {label}
      <input
        name={name} defaultValue={value} maxLength={field.max}
        type={field.kind === "email" ? "email" : "text"}
        inputMode={field.kind === "digits" ? "numeric" : undefined}
      />
    </label>
  );
}

/** Lista de pasos editable: añadir, quitar y reordenar. Viaja en un campo oculto como JSON. */
function StepsEditor({ initial }: { initial: Step[] }) {
  const [steps, setSteps] = useState<Step[]>(initial);
  const set = (i: number, patch: Partial<Step>) => setSteps((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setSteps((s) => { const j = i + d; if (j < 0 || j >= s.length) return s; const c = [...s]; [c[i], c[j]] = [c[j], c[i]]; return c; });

  return (
    <fieldset className={styles.fieldset}>
      <legend>Pasos ({steps.length} de {MAX_STEPS})</legend>
      <input type="hidden" name="steps" value={JSON.stringify(steps)} />
      {steps.map((s, i) => (
        <div key={i} className={styles.stepRow}>
          <div className={styles.stepHead}>
            <b>Paso {i + 1}</b>
            <span className={styles.rowActions}>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir el paso ${i + 1}`}>↑</button>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, 1)} disabled={i === steps.length - 1} aria-label={`Bajar el paso ${i + 1}`}>↓</button>
              <button type="button" className={styles.btnGhost} onClick={() => setSteps((x) => x.filter((_, k) => k !== i))} disabled={steps.length <= 1} aria-label={`Quitar el paso ${i + 1}`}>Quitar</button>
            </span>
          </div>
          <div className={styles.grid}>
            <label>Título (español)<input value={s.title_es} maxLength={60} onChange={(e) => set(i, { title_es: e.target.value })} /></label>
            <label>Título (inglés)<input value={s.title_en} maxLength={60} onChange={(e) => set(i, { title_en: e.target.value })} /></label>
            <label>Texto (español)<input value={s.text_es} maxLength={160} onChange={(e) => set(i, { text_es: e.target.value })} /></label>
            <label>Texto (inglés)<input value={s.text_en} maxLength={160} onChange={(e) => set(i, { text_en: e.target.value })} /></label>
          </div>
        </div>
      ))}
      {steps.length < MAX_STEPS && (
        <button type="button" className={styles.btnGhost}
          onClick={() => setSteps((x) => [...x, { title_es: "", title_en: "", text_es: "", text_en: "" }])}>
          + Añadir un paso
        </button>
      )}
    </fieldset>
  );
}

/** Formulario de una sección del inicio, dibujado a partir de su definición (src/content/editable.ts). */
export function ContentForm({ def, values, steps }: { def: EditableSection; values: Values; steps?: Step[] }) {
  const { state, pending, onSubmit } = useAdminForm(saveContent);

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <input type="hidden" name="section" value={def.key} />
      <div className={styles.grid}>
        {def.fields.map((f) => {
          if (f.kind === "image") {
            return (
              <div key={f.key} className={styles.wide}>
                <ImageField name={f.key} label={f.label} hint={f.hint ?? ""} initial={text(values[f.key]) || null}
                  prefix={`site/${def.key}`} ratio="16 / 10" maxWidth={520} />
              </div>
            );
          }
          if (f.kind === "toggle") {
            return (
              <label key={f.key} className={`${styles.check} ${styles.wide}`}>
                <input type="checkbox" name={f.key} defaultChecked={values[f.key] !== false} />
                <span>{f.label}</span>
              </label>
            );
          }
          if (f.bilingual) {
            return (
              <div key={f.key} className={`${styles.pair} ${styles.wide}`}>
                <Input field={f} name={`${f.key}_es`} value={text(values[`${f.key}_es`])} label={`${f.label} (español)`} />
                <Input field={f} name={`${f.key}_en`} value={text(values[`${f.key}_en`])} label={`${f.label} (inglés)`} />
              </div>
            );
          }
          return (
            <div key={f.key} className={styles.wide}>
              <Input field={f} name={f.key} value={text(values[f.key])} label={f.label} />
              {f.hint && <p className={styles.smallHint}>{f.hint}</p>}
            </div>
          );
        })}
      </div>

      {def.steps && <StepsEditor initial={steps ?? []} />}

      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
