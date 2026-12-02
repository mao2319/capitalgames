"use client";

import { useRef, useState } from "react";
import { validateGame, type GameName } from "@/lib/letsgo-schema";
import { publishKnowledge } from "../../letsgo-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

/**
 * Editor del contenido de un juego: JSON con validación en vivo (las mismas reglas que la app),
 * formatear, descargar, publicar una versión nueva o volver al contenido original.
 */
export function KnowledgeEditor({ name, initial, guide, items }: { name: GameName; initial: string; guide: string; items: string }) {
  const { state, pending, onSubmit } = useAdminForm(publishKnowledge);
  const [json, setJson] = useState(initial);
  const [check, setCheck] = useState<{ ok: boolean; message: string } | null>(null);
  const mode = useRef<HTMLInputElement>(null);

  const validate = () => {
    try {
      const parsed = JSON.parse(json) as Record<string, unknown>;
      const result = validateGame(name, { ...parsed, version: 1 });
      setCheck(result.ok ? { ok: true, message: `Válido: ${result.count} ${items}.` } : { ok: false, message: result.message });
      return result.ok;
    } catch {
      setCheck({ ok: false, message: "No es un JSON válido: revisa comas, comillas y llaves." });
      return false;
    }
  };

  const format = () => {
    try {
      setJson(JSON.stringify(JSON.parse(json), null, 2));
    } catch {
      validate();
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form
      onSubmit={(e) => {
        if (mode.current?.value === "publish" && !validate()) { e.preventDefault(); return; }
        if (mode.current?.value === "restore" && !confirm("¿Volver al contenido original? Se publicará como una versión nueva.")) { e.preventDefault(); return; }
        onSubmit(e);
      }}
      className={styles.cardForm}
    >
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="mode" defaultValue="publish" ref={mode} />
      <p className={styles.smallHint}>{guide}</p>
      <textarea
        name="json"
        value={json}
        onChange={(e) => { setJson(e.target.value); setCheck(null); }}
        className={styles.codeArea}
        spellCheck={false}
        aria-label={`Contenido JSON de ${name}`}
      />
      {check && <p role={check.ok ? "status" : "alert"} className={check.ok ? styles.ok : styles.error}>{check.message}</p>}
      <footer className={styles.rowActions}>
        <button type="button" className={styles.btnGhost} onClick={validate}>Validar</button>
        <button type="button" className={styles.btnGhost} onClick={format}>Formatear</button>
        <button type="button" className={styles.btnGhost} onClick={download}>Descargar</button>
        <button type="submit" className={styles.btnGhost} disabled={pending} onClick={() => { if (mode.current) mode.current.value = "restore"; }}>
          Restaurar original
        </button>
        <button type="submit" className="btn btn-sun" disabled={pending} onClick={() => { if (mode.current) mode.current.value = "publish"; }}>
          {pending ? "Publicando…" : "Publicar nueva versión"}
        </button>
      </footer>
      {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
    </form>
  );
}
