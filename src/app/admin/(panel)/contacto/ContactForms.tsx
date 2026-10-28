"use client";

import { useState } from "react";
import { MAX_SOCIALS, OTHER_NETWORK, SOCIAL_NETWORKS, type SocialItem } from "@/content/editable";
import { saveSocial } from "../../site-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

type Row = { network: string; custom: string; url: string };

const isPreset = (name: string) => (SOCIAL_NETWORKS as readonly string[]).includes(name);
const toRow = (i: SocialItem): Row => (isPreset(i.name) ? { network: i.name, custom: "", url: i.url } : { network: OTHER_NETWORK, custom: i.name, url: i.url });
const nameOf = (r: Row) => (r.network === OTHER_NETWORK ? r.custom.trim() : r.network);

/** Lista de redes sociales: añadir, quitar y reordenar. Cada una tiene su nombre y su enlace. */
export function SocialForm({ initial }: { initial: SocialItem[] }) {
  const { state, pending, onSubmit } = useAdminForm(saveSocial);
  const [rows, setRows] = useState<Row[]>(initial.map(toRow));
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setRows((r) => { const j = i + d; if (j < 0 || j >= r.length) return r; const c = [...r]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const items: SocialItem[] = rows.map((r) => ({ name: nameOf(r), url: r.url.trim() }));

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      {rows.length === 0 && <p className={styles.hint}>No hay redes sociales: no se mostrará ninguna en el sitio. Añade la primera con el botón de abajo.</p>}

      {rows.map((r, i) => (
        <div key={i} className={styles.stepRow}>
          <div className={styles.stepHead}>
            <b>{nameOf(r) || "Red social"}</b>
            <span className={styles.rowActions}>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${nameOf(r) || "la red"}`}>↑</button>
              <button type="button" className={styles.btnGhost} onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Bajar ${nameOf(r) || "la red"}`}>↓</button>
              <button type="button" className={styles.btnGhost} onClick={() => setRows((x) => x.filter((_, k) => k !== i))} aria-label={`Quitar ${nameOf(r) || "la red"}`}>Quitar</button>
            </span>
          </div>
          <div className={styles.grid}>
            <label>
              Red social
              <select value={r.network} onChange={(e) => set(i, { network: e.target.value })}>
                {SOCIAL_NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
                <option value={OTHER_NETWORK}>{OTHER_NETWORK} (escribir el nombre)</option>
              </select>
            </label>
            {r.network === OTHER_NETWORK ? (
              <label>
                Nombre de la red
                <input value={r.custom} maxLength={30} onChange={(e) => set(i, { custom: e.target.value })} placeholder="Por ejemplo, Kick" />
              </label>
            ) : <span />}
            <label className={styles.wide}>
              Enlace del perfil
              <input type="url" value={r.url} maxLength={300} onChange={(e) => set(i, { url: e.target.value })} placeholder="https://…" />
            </label>
          </div>
        </div>
      ))}

      {rows.length < MAX_SOCIALS && (
        <button type="button" className={styles.btnGhost} onClick={() => setRows((r) => [...r, { network: "Facebook", custom: "", url: "" }])}>
          + Añadir una red social
        </button>
      )}

      <p className={styles.smallHint}>
        Aparecen en el pie de página y en la sección de contacto, en este orden. El nombre de usuario que se ve se toma del enlace. Hasta {MAX_SOCIALS} redes.
      </p>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar redes"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
