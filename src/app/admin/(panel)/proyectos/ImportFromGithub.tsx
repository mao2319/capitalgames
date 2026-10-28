"use client";

import { useState } from "react";
import { importGithubProjects, previewGithubImport, type ImportGroup } from "../../project-actions";
import styles from "../../admin.module.css";

type Row = ImportGroup & { checked: boolean };

const STATUS_TEXT: Record<ImportGroup["status"], string> = {
  new: "Se creará",
  merge: "Ya existe: se le añaden los repositorios que falten",
  exists: "Ya está registrado",
};

/**
 * Importa proyectos desde una cuenta de GitHub: agrupa los repositorios (la web, Android e iOS de un mismo producto
 * quedan juntos), muestra cuáles ya existen y crea solo los que faltan. Nunca duplica un repositorio ya registrado.
 */
export function ImportFromGithub({ defaultAccount }: { defaultAccount: string }) {
  const [account, setAccount] = useState(defaultAccount);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [scan, setScan] = useState(true);
  const [busy, setBusy] = useState<"" | "find" | "import">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (i: number, patch: Partial<Row>) => setRows((l) => l && l.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const chosen = (rows ?? []).filter((r) => r.checked && r.status !== "exists");

  async function find() {
    setBusy("find"); setMessage(null);
    const res = await previewGithubImport(account);
    setBusy("");
    if (!res.ok) { setRows(null); return setMessage({ ok: false, text: res.message }); }
    setRows(res.groups.map((g) => ({ ...g, checked: g.status !== "exists" && !g.profile })));
    const fresh = res.groups.filter((g) => g.status !== "exists").length;
    setMessage({ ok: true, text: `${res.groups.length} proyectos posibles en la cuenta; ${fresh} por importar, ${res.groups.length - fresh} ya registrados.` });
  }

  async function run() {
    setBusy("import"); setMessage(null);
    const res = await importGithubProjects(
      account,
      chosen.map((r) => ({ name: r.name, repos: r.repos.filter((x) => !x.linkedTo).map((x) => ({ url: x.url, label: x.label })) })),
      scan,
    );
    if (!res.ok) { setBusy(""); return setMessage({ ok: false, text: res.message }); }
    const parts = [
      res.created ? `${res.created} creado${res.created === 1 ? "" : "s"}` : "",
      res.merged ? `${res.merged} actualizado${res.merged === 1 ? "" : "s"} con repositorios nuevos` : "",
      res.skipped ? `${res.skipped} omitido${res.skipped === 1 ? "" : "s"} (ya existían)` : "",
      scan ? `tecnologías escaneadas en ${res.scanned}` : "",
    ].filter(Boolean);
    // Se vuelve a leer GitHub para que la lista muestre lo recién importado como «ya registrado».
    const again = await previewGithubImport(account);
    setBusy("");
    if (again.ok) setRows(again.groups.map((g) => ({ ...g, checked: false })));
    setMessage({ ok: true, text: `${parts.join(" · ") || "Nada que importar."}.${res.note ? ` Aviso: ${res.note}` : ""}` });
  }

  return (
    <div className={styles.ghBox}>
      <div className={styles.ghAccount}>
        <label>
          Cuenta de GitHub
          <input value={account} onChange={(e) => setAccount(e.target.value)} maxLength={39} placeholder="mao2319" autoComplete="off" spellCheck={false} />
        </label>
        <button type="button" className={styles.btnGhost} onClick={find} disabled={busy !== "" || !account.trim()}>
          {busy === "find" ? "Buscando…" : rows ? "Volver a buscar" : "Buscar repositorios"}
        </button>
      </div>

      {rows && (
        <ul className={styles.importList}>
          {rows.map((r, i) => (
            <li key={r.slug} className={r.status === "exists" ? styles.importDone : undefined}>
              <label className={styles.importHead}>
                <input type="checkbox" checked={r.checked && r.status !== "exists"} disabled={r.status === "exists"} onChange={(e) => set(i, { checked: e.target.checked })} aria-label={`Importar ${r.name}`} />
                <span>
                  {r.status === "exists" ? <b>{r.existingName ?? r.name}</b> : (
                    <input
                      className={styles.importName} value={r.name} maxLength={80} aria-label={`Nombre del proyecto ${r.name}`}
                      onChange={(e) => set(i, { name: e.target.value })} onClick={(e) => e.preventDefault()}
                    />
                  )}
                  <small>{r.profile ? "Repositorio de perfil de la cuenta · " : ""}{r.status === "merge" && r.existingName ? `${STATUS_TEXT.merge} «${r.existingName}»` : STATUS_TEXT[r.status]}</small>
                </span>
              </label>
              <ul className={styles.importRepos}>
                {r.repos.map((x) => (
                  <li key={x.url}>
                    <a href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a>
                    {x.label && <span className={styles.badge}>{x.label}</span>}
                    {x.private && <small> privado</small>}
                    {x.linkedTo && <small> · ya está en «{x.linkedTo}»</small>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {rows && (
        <div className={styles.ghActions}>
          <label className={styles.checkRow}>
            <input type="checkbox" checked={scan} onChange={(e) => setScan(e.target.checked)} />
            <span>Escanear las tecnologías de cada proyecto al importar</span>
          </label>
          <button type="button" className="btn btn-sun" onClick={run} disabled={busy !== "" || chosen.length === 0}>
            {busy === "import" ? "Importando…" : `Importar ${chosen.length} proyecto${chosen.length === 1 ? "" : "s"}`}
          </button>
        </div>
      )}
      {message && <p role={message.ok ? "status" : "alert"} className={message.ok ? styles.ok : styles.error}>{message.text}</p>}
      <p className={styles.smallHint}>
        Los repositorios con el mismo nombre base (por ejemplo ventas365.android y ventas365.apple) se agrupan en un solo proyecto; puedes corregir el nombre antes de importar.
        Un repositorio que ya está en un proyecto no se vuelve a crear.
      </p>
    </div>
  );
}
