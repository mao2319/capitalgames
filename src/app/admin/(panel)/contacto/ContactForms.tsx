"use client";

import { saveCta, saveSocial } from "../../site-actions";
import { useAdminForm } from "../../useAdminForm";
import styles from "../../admin.module.css";

type Btn = { label_es?: string; label_en?: string; url?: string; title_es?: string; title_en?: string };

function Status({ state }: { state: { ok: boolean; message: string } }) {
  return state.message ? <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p> : null;
}

export function CtaForm({ hero, contact }: { hero: Btn; contact: Btn }) {
  const { state, pending, onSubmit } = useAdminForm(saveCta);
  return (
    <form onSubmit={onSubmit} className={styles.card}>
      <h2>Botones de contacto</h2>

      <fieldset className={styles.fieldset}>
        <legend>Botón principal del inicio</legend>
        <div className={styles.grid}>
          <label>Texto (español)<input name="hero_label_es" defaultValue={hero.label_es ?? ""} maxLength={60} /></label>
          <label>Texto (inglés)<input name="hero_label_en" defaultValue={hero.label_en ?? ""} maxLength={60} /></label>
          <label className={styles.wide}>
            Al hacer clic abre
            <input name="hero_url" defaultValue={hero.url ?? ""} maxLength={500} placeholder="https://wa.me/573016226348" />
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Sección «Hablemos desde Bogotá»</legend>
        <div className={styles.grid}>
          <label>Título (español)<input name="contact_title_es" defaultValue={contact.title_es ?? ""} maxLength={80} /></label>
          <label>Título (inglés)<input name="contact_title_en" defaultValue={contact.title_en ?? ""} maxLength={80} /></label>
          <label>Texto del botón (español)<input name="contact_label_es" defaultValue={contact.label_es ?? ""} maxLength={60} /></label>
          <label>Texto del botón (inglés)<input name="contact_label_en" defaultValue={contact.label_en ?? ""} maxLength={60} /></label>
          <label className={styles.wide}>
            Al hacer clic abre
            <input name="contact_url" defaultValue={contact.url ?? ""} maxLength={500} placeholder="https://wa.me/573016226348" />
          </label>
        </div>
      </fieldset>

      <p className={styles.smallHint}>
        El enlace puede ser una dirección <b>https://</b> (por ejemplo WhatsApp con un mensaje: <code>https://wa.me/573016226348?text=Hola</code>),
        un correo <code>mailto:…</code>, un teléfono <code>tel:…</code> o un ancla como <code>#contacto</code>. Si dejas un campo vacío, el sitio usa su valor por defecto.
      </p>
      <footer>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar botones"}</button>
        <Status state={state} />
      </footer>
    </form>
  );
}

export function SocialForm({ instagram, tiktok }: { instagram: string; tiktok: string }) {
  const { state, pending, onSubmit } = useAdminForm(saveSocial);
  return (
    <form onSubmit={onSubmit} className={styles.card}>
      <h2>Redes sociales</h2>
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
        <Status state={state} />
      </footer>
    </form>
  );
}
