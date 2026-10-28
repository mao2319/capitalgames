"use client";

import { useState } from "react";
import type { GithubData, GithubRepoData, GithubRepoItem } from "@/lib/github";
import type { StackKey } from "@/content/stack";
import type { Evidence } from "@/lib/github-stack";
import { listGithubRepos, scanProjectStack, syncProjectGithub } from "../../project-actions";
import styles from "../../admin.module.css";

export type RepoRef = { url: string; label: string };

const LABELS = ["Web", "Android", "iOS", "API / Backend", "Escritorio", "Documentación"];

/** Adivina la etiqueta de un repositorio por su nombre (por ejemplo ventas365-android → Android). */
function guessLabel(name: string) {
  const n = name.toLowerCase();
  if (/android/.test(n)) return "Android";
  if (/(^|[-_.])ios([-_.]|$)|iphone|swift/.test(n)) return "iOS";
  if (/(api|back|server)/.test(n)) return "API / Backend";
  if (/(web|front|site|portal)/.test(n)) return "Web";
  return "";
}

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—");

function RepoCard({ repo, label }: { repo: GithubRepoData; label: string }) {
  return (
    <article className={styles.ghCard}>
      <header>
        <a href={repo.url} target="_blank" rel="noopener noreferrer"><b>{repo.fullName}</b></a>
        {label && <span className={styles.badge}>{label}</span>}
        <span className={styles.ghMeta}>{repo.private ? "Privado" : "Público"}{repo.archived ? " · Archivado" : ""}</span>
      </header>
      {repo.description && <p>{repo.description}</p>}
      {repo.languages.length > 0 && <p className={styles.ghMeta}>{repo.languages.map((l) => `${l.name} ${l.percent}%`).join(" · ")}</p>}
      <p className={styles.ghMeta}>
        Rama {repo.defaultBranch} · último cambio {date(repo.pushedAt)} · {repo.openIssues} issues abiertos · {repo.stars} estrellas
      </p>
      {repo.lastCommit && (
        <p className={styles.ghMeta}>
          Último commit: <a href={repo.lastCommit.url} target="_blank" rel="noopener noreferrer">{repo.lastCommit.message}</a>
          {repo.lastCommit.author ? ` — ${repo.lastCommit.author}` : ""}, {date(repo.lastCommit.date)}
        </p>
      )}
    </article>
  );
}

/**
 * Conexión del proyecto con GitHub: se escribe la cuenta, se buscan sus repositorios y se eligen uno o varios
 * (web, Android, iOS…). «Sincronizar» trae de GitHub la descripción, los lenguajes y el último commit de cada uno.
 */
export function GithubSection({
  projectId, initialAccount, initialRepos, initialData, initialSyncedAt, onDetected,
}: {
  projectId?: string;
  initialAccount: string;
  initialRepos: RepoRef[];
  initialData: GithubData | null;
  initialSyncedAt: string | null;
  /** Recibe las tecnologías detectadas y devuelve cuántas son nuevas para la ficha. */
  onDetected: (stack: Record<StackKey, string[]>, evidence: Evidence[]) => number;
}) {
  const [account, setAccount] = useState(initialAccount);
  const [repos, setRepos] = useState<RepoRef[]>(initialRepos);
  const [available, setAvailable] = useState<GithubRepoItem[] | null>(null);
  const [data, setData] = useState<GithubData | null>(initialData);
  const [syncedAt, setSyncedAt] = useState<string | null>(initialSyncedAt);
  const [busy, setBusy] = useState<"" | "list" | "sync" | "scan">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState("");

  const isSelected = (url: string) => repos.some((r) => r.url.toLowerCase() === url.toLowerCase());
  const toggle = (r: GithubRepoItem) =>
    setRepos((list) => (isSelected(r.url) ? list.filter((x) => x.url.toLowerCase() !== r.url.toLowerCase()) : [...list, { url: r.url, label: guessLabel(r.name) }]));
  const setLabel = (i: number, label: string) => setRepos((l) => l.map((r, k) => (k === i ? { ...r, label } : r)));

  async function find() {
    setBusy("list"); setMessage(null);
    const res = await listGithubRepos(account);
    setBusy("");
    if (!res.ok) return setMessage({ ok: false, text: res.message });
    setAvailable(res.repos);
    setMessage({ ok: true, text: `${res.repos.length} repositorio${res.repos.length === 1 ? "" : "s"} en la cuenta. Marca los de este proyecto.` });
  }

  async function sync() {
    if (!projectId) return;
    setBusy("sync"); setMessage(null);
    const res = await syncProjectGithub(projectId, account, repos);
    setBusy("");
    if (!res.ok) return setMessage({ ok: false, text: res.message });
    setData(res.data); setSyncedAt(res.syncedAt);
    setRepos((list) => list.map((r, i) => ({ ...r, url: res.data.repos[i]?.url ?? r.url })));
    const added = res.stack ? onDetected(res.stack, res.evidence) : 0;
    setMessage({
      ok: true,
      text: `Sincronizado con GitHub y guardado en la ficha.${res.stack ? ` Tecnologías detectadas: ${added} nueva${added === 1 ? "" : "s"} marcada${added === 1 ? "" : "s"} (revisa «Tecnologías» y guarda).` : ""}`,
    });
  }

  async function scan() {
    setBusy("scan"); setMessage(null);
    const res = await scanProjectStack(account, repos);
    setBusy("");
    if (!res.ok) return setMessage({ ok: false, text: res.message });
    const added = onDetected(res.stack, res.evidence);
    const total = Object.values(res.stack).reduce((n, l) => n + l.length, 0);
    setMessage({
      ok: true,
      text: total === 0
        ? "No se reconoció ninguna tecnología en los archivos de configuración de estos repositorios."
        : `Se detectaron ${total} tecnologías y se marcaron ${added} nuevas en «Tecnologías». Revisa la lista y guarda la ficha.${res.truncated ? " El repositorio es muy grande: el escaneo pudo quedar incompleto." : ""}`,
    });
  }

  const shown = (available ?? []).filter((r) => r.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const detail = (url: string) => data?.repos.find((r) => r.url.toLowerCase() === url.toLowerCase());

  return (
    <div className={styles.ghBox}>
      <input type="hidden" name="github_account" value={account.trim()} />
      <input type="hidden" name="repos" value={JSON.stringify(repos)} />

      <div className={styles.ghAccount}>
        <label>
          Usuario o cuenta de GitHub
          <input value={account} onChange={(e) => setAccount(e.target.value)} maxLength={39} placeholder="mao2319" autoComplete="off" spellCheck={false} />
        </label>
        <button type="button" className={styles.btnGhost} onClick={find} disabled={busy !== "" || !account.trim()}>
          {busy === "list" ? "Buscando…" : "Buscar repositorios"}
        </button>
      </div>

      {available && (
        <div className={styles.ghList}>
          {available.length > 8 && (
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar por nombre…" aria-label="Filtrar repositorios" />
          )}
          <ul>
            {shown.map((r) => (
              <li key={r.url}>
                <label className={styles.ghPick}>
                  <input type="checkbox" checked={isSelected(r.url)} onChange={() => toggle(r)} />
                  <span>
                    <b>{r.name}</b>{r.private ? " · privado" : ""}
                    <small>{[r.language, r.description].filter(Boolean).join(" — ") || "Sin descripción"}</small>
                  </span>
                </label>
              </li>
            ))}
            {shown.length === 0 && <li className={styles.hint}>Ningún repositorio coincide.</li>}
          </ul>
        </div>
      )}

      <h4 className={styles.ghTitle}>Repositorios del proyecto ({repos.length})</h4>
      {repos.length === 0 && <p className={styles.hint}>Todavía no hay repositorios. Busca los de la cuenta y márcalos, por ejemplo el de la web, el de Android y el de iOS.</p>}
      {repos.map((r, i) => (
        <div key={r.url} className={styles.ghRepo}>
          <div className={styles.ghRepoHead}>
            <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url.replace("https://github.com/", "")}</a>
            <button type="button" className={styles.btnGhost} onClick={() => setRepos((l) => l.filter((_, k) => k !== i))} aria-label={`Quitar ${r.url.replace("https://github.com/", "")}`}>Quitar</button>
          </div>
          <label>
            Para qué es (Web, Android, iOS…)
            <input value={r.label} onChange={(e) => setLabel(i, e.target.value)} maxLength={40} list="gh-labels" placeholder="Web" />
          </label>
          {detail(r.url) && <RepoCard repo={detail(r.url)!} label="" />}
        </div>
      ))}
      <datalist id="gh-labels">{LABELS.map((l) => <option key={l} value={l} />)}</datalist>

      <div className={styles.ghActions}>
        {projectId ? (
          <button type="button" className={styles.btnGhost} onClick={sync} disabled={busy !== "" || !account.trim() || repos.length === 0}>
            {busy === "sync" ? "Sincronizando…" : "Sincronizar con GitHub"}
          </button>
        ) : (
          <p className={styles.smallHint}>Al crear el proyecto podrás sincronizar los datos de GitHub.</p>
        )}
        <button type="button" className={styles.btnGhost} onClick={scan} disabled={busy !== "" || !account.trim() || repos.length === 0}>
          {busy === "scan" ? "Escaneando…" : "Escanear tecnologías"}
        </button>
        {syncedAt && <span className={styles.ghMeta}>Última sincronización: {new Date(syncedAt).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</span>}
      </div>
      {message && <p role={message.ok ? "status" : "alert"} className={message.ok ? styles.ok : styles.error}>{message.text}</p>}
      <p className={styles.smallHint}>
        Se consulta la API pública de GitHub. Los repositorios privados solo aparecen si el servidor tiene configurado un token de lectura (variable GITHUB_TOKEN). «Guardar» de la ficha conserva la cuenta y los repositorios elegidos.
      </p>
    </div>
  );
}
