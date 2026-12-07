"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GAME_FORMS, TRAIT_LABELS, type FieldSpec, type Item } from "@/lib/letsgo-forms";
import { GAMES, TRAITS, validateGame, type GameName } from "@/lib/letsgo-schema";
import { publishKnowledge } from "../../letsgo-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const normalize = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Lista separada por comas: se edita como texto y se guarda como arreglo al salir del campo. */
function ListInput({ value, onChange, label, hint }: { value: string[]; onChange: (v: string[]) => void; label: string; hint: string }) {
  const [draft, setDraft] = useState(value.join(", "));
  return (
    <label className={styles.wide}>
      {label}
      <textarea
        rows={2}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onChange(draft.split(",").map((w) => w.trim()).filter(Boolean))}
      />
      <span className={styles.smallHint}>{hint}</span>
    </label>
  );
}

function Field({ spec, item, set }: { spec: FieldSpec; item: Item; set: (patch: Item) => void }) {
  switch (spec.kind) {
    case "text":
      return (
        <label className={spec.wide ? styles.wide : undefined}>
          {spec.label}
          <input value={str(item[spec.key])} maxLength={spec.max} placeholder={spec.placeholder}
            onChange={(e) => set({ [spec.key]: e.target.value })} />
        </label>
      );
    case "select":
      return (
        <label>
          {spec.label}
          <select value={String(item[spec.key] ?? "")}
            onChange={(e) => set({ [spec.key]: spec.numeric ? Number(e.target.value) : e.target.value })}>
            {spec.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      );
    case "number":
      return (
        <label>
          {spec.label}
          <input type="number" step={spec.step ?? "1"} value={typeof item[spec.key] === "number" ? (item[spec.key] as number) : ""}
            onChange={(e) => set({ [spec.key]: e.target.value === "" ? null : Number(e.target.value) })} />
        </label>
      );
    case "digits": {
      const value = Array.isArray(item[spec.key]) ? (item[spec.key] as number[]).join(", ") : "";
      return (
        <label>
          {spec.label}
          <input defaultValue={value} placeholder="Ej.: 5, 8" inputMode="numeric"
            onBlur={(e) => set({ [spec.key]: e.target.value.split(/[,\s]+/).filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 9) })} />
        </label>
      );
    }
    case "list":
      return <ListInput key={arr(item[spec.key]).join("|")} value={arr(item[spec.key])} label={spec.label} hint={spec.hint} onChange={(v) => set({ [spec.key]: v })} />;
    case "pair": {
      const pair = arr(item[spec.key]);
      return (
        <div className={`${styles.pair} ${styles.wide}`}>
          <label>{spec.label} (español)
            <input value={pair[0] ?? ""} onChange={(e) => set({ [spec.key]: [e.target.value, pair[1] ?? ""] })} />
          </label>
          <label>{spec.label} (inglés)
            <input value={pair[1] ?? ""} onChange={(e) => set({ [spec.key]: [pair[0] ?? "", e.target.value] })} />
          </label>
        </div>
      );
    }
    case "options": {
      const es = arr(item[spec.keyEs]);
      const en = arr(item[spec.keyEn]);
      const answer = Number(item[spec.answerKey] ?? 0);
      const update = (list: string[], i: number, v: string) => Array.from({ length: spec.count }, (_, k) => (k === i ? v : list[k] ?? ""));
      return (
        <fieldset className={`${styles.fieldset} ${styles.wide}`}>
          <legend>Opciones · marca la correcta (la app las baraja en cada partida)</legend>
          {Array.from({ length: spec.count }, (_, i) => (
            <div key={i} className={styles.optionRow}>
              <label className={styles.check}>
                <input type="radio" checked={answer === i} onChange={() => set({ [spec.answerKey]: i })} />
                <span>{"ABCD"[i]}{answer === i ? " ✓" : ""}</span>
              </label>
              <input aria-label={`Opción ${"ABCD"[i]} en español`} placeholder="Español" value={es[i] ?? ""}
                onChange={(e) => set({ [spec.keyEs]: update(es, i, e.target.value) })} />
              <input aria-label={`Opción ${"ABCD"[i]} en inglés`} placeholder="Inglés" value={en[i] ?? ""}
                onChange={(e) => set({ [spec.keyEn]: update(en, i, e.target.value) })} />
            </div>
          ))}
        </fieldset>
      );
    }
    case "traits": {
      const selected = new Set(arr(item[spec.key]));
      return (
        <fieldset className={`${styles.fieldset} ${styles.wide}`}>
          <legend>{spec.label}</legend>
          <div className={styles.traitGrid}>
            {TRAITS.map((t) => (
              <label key={t} className={styles.check}>
                <input type="checkbox" checked={selected.has(t)}
                  onChange={(e) => {
                    const next = new Set(selected);
                    if (e.target.checked) next.add(t); else next.delete(t);
                    set({ [spec.key]: TRAITS.filter((x) => next.has(x)) });
                  }} />
                <span>{TRAIT_LABELS[t]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      );
    }
  }
}

/**
 * Formulario organizado de un juego: lista de elementos con búsqueda, agregar, editar, ordenar y quitar.
 * Al publicar se valida con las mismas reglas de la app y se guarda como una versión nueva.
 */
export function GameEditor({ name, initial }: { name: GameName; initial: Record<string, unknown> }) {
  const form = GAME_FORMS[name];
  const game = GAMES[name];
  const { state, pending, onSubmit } = useAdminForm(publishKnowledge);
  const [items, setItems] = useState<Item[]>(() => (initial[form.listKey] as Item[] | undefined) ?? []);
  const [open, setOpen] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const mode = useRef<HTMLInputElement>(null);
  const lastMode = useRef("publish");

  // Al restaurar el original, se recarga para mostrar el contenido restaurado.
  useEffect(() => {
    if (state.ok && lastMode.current === "restore") window.location.reload();
  }, [state]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return items.map((item, index) => ({ item, index })).filter(({ item }) => !q || normalize(JSON.stringify(item)).includes(q));
  }, [items, query]);

  const update = (index: number, patch: Item) => {
    setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));
    setDirty(true);
    setProblem(null);
  };
  const add = () => {
    setItems((list) => [form.blank(), ...list]);
    setOpen(0);
    setQuery("");
    setDirty(true);
  };
  const remove = (index: number) => {
    if (!confirm(`¿Quitar est${form.noun.endsWith("a") ? "a" : "e"} ${form.noun}?`)) return;
    setItems((list) => list.filter((_, i) => i !== index));
    setOpen(null);
    setDirty(true);
  };
  const move = (index: number, d: -1 | 1) => {
    setItems((list) => {
      const j = index + d;
      if (j < 0 || j >= list.length) return list;
      const c = [...list];
      [c[index], c[j]] = [c[j], c[index]];
      return c;
    });
    setOpen((o) => (o === index ? index + d : o));
    setDirty(true);
  };

  /** Valida y, si hay un error, abre el elemento que lo tiene. */
  const check = () => {
    const result = validateGame(name, { [form.listKey]: items, version: 1 });
    if (result.ok) { setProblem(null); return true; }
    const match = result.message.match(new RegExp(`${form.listKey} › (\\d+)`));
    if (match) { setOpen(Number(match[1])); setQuery(""); }
    setProblem(match ? `${form.noun[0].toUpperCase()}${form.noun.slice(1)} ${Number(match[1]) + 1}: ${result.message}` : result.message);
    return false;
  };

  return (
    <form
      className={styles.cardForm}
      onSubmit={(e) => {
        if (mode.current?.value === "publish" && !check()) { e.preventDefault(); return; }
        if (mode.current?.value === "restore" && !confirm("¿Volver al contenido original? Se publicará como una versión nueva.")) { e.preventDefault(); return; }
        lastMode.current = mode.current?.value ?? "publish";
        onSubmit(e);
        setDirty(false);
      }}
    >
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="mode" defaultValue="publish" ref={mode} />
      <input type="hidden" name="json" value={JSON.stringify({ [form.listKey]: items })} />

      <div className={styles.searchBar}>
        <input type="search" placeholder={`Buscar en ${items.length} ${game.items}…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar" />
        <button type="button" className="btn btn-sun" onClick={add}>+ Agregar {form.noun}</button>
      </div>

      <ol className={styles.itemList}>
        {visible.map(({ item, index }) => (
          <li key={index} className={`${styles.itemRow} ${open === index ? styles.itemOpen : ""}`}>
            <div className={styles.itemHead}>
              <button type="button" className={styles.itemToggle} onClick={() => setOpen(open === index ? null : index)} aria-expanded={open === index}>
                <span className={styles.itemIndex}>{index + 1}</span>
                <span className={styles.itemSummary}>{form.summary(item) || `Nuev${form.noun.endsWith("a") ? "a" : "o"} ${form.noun}`}</span>
              </button>
              <span className={styles.rowActions}>
                <button type="button" className={styles.btnGhost} onClick={() => move(index, -1)} disabled={index === 0} aria-label="Subir">↑</button>
                <button type="button" className={styles.btnGhost} onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label="Bajar">↓</button>
                <button type="button" className={styles.btnGhost} onClick={() => remove(index)}>Quitar</button>
              </span>
            </div>
            {open === index && (
              <div className={styles.grid}>
                {form.fields.map((spec, k) => <Field key={k} spec={spec} item={item} set={(patch) => update(index, patch)} />)}
              </div>
            )}
          </li>
        ))}
        {visible.length === 0 && <li className={styles.smallHint}>No hay resultados para «{query}».</li>}
      </ol>

      {problem && <p role="alert" className={styles.error}>{problem}</p>}
      <footer className={styles.stickyBar}>
        <span className={styles.smallHint}>{dirty ? "Hay cambios sin publicar." : `${items.length} ${game.items}.`}</span>
        <span className={styles.rowActions}>
          <button type="submit" className={styles.btnGhost} disabled={pending} onClick={() => { if (mode.current) mode.current.value = "restore"; }}>
            Restaurar original
          </button>
          <button type="submit" className="btn btn-sun" disabled={pending} onClick={() => { if (mode.current) mode.current.value = "publish"; }}>
            {pending ? "Publicando…" : "Publicar nueva versión"}
          </button>
        </span>
      </footer>
      {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
    </form>
  );
}
