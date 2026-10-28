"use client";

import { saveSocial } from "../../site-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

export function SocialForm({ instagram, tiktok }: { instagram: string; tiktok: string }) {
  const { state, pending, onSubmit } = useAdminForm(saveSocial);
  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <div className={styles.grid}>
        <label>
          Instagram
          <input name="instagram" type="url" defaultValue={instagram} maxLength={300} placeholder="https://instagram.com/capital.games.colombia" />
        </label>
        <label>
          TikTok
          <input name="tiktok" type="url" defaultValue={tiktok} maxLength={300} placeholder="https://tiktok.com/@capital.games.colombia" />
        </label>
      </div>
      <p className={styles.smallHint}>Aparecen en el pie de página y en la sección de contacto. El nombre de usuario que se ve se toma de la dirección.</p>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar redes"}</button>
        {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
      </footer>
    </form>
  );
}
