"use client";

import { DEFAULT_APPS, GAMES, SECTION_ICONS, SECTIONS, type LetsGoConfigData } from "@/lib/letsgo-config";
import { ImageField } from "../../../ImageField";
import { saveLetsGoConfig } from "../../../letsgo-config-actions";
import { useAdminForm } from "../../../useAdminForm";
import styles from "../../../admin.module.css";

const ICON_HINT = "PNG cuadrado, idealmente 1024 × 1024 px, sin esquinas redondeadas (la app las redondea).";

/** Formulario de secciones, apps e iconos de la app Lets Go MyCar. */
export function ConfigForm({ config }: { config: LetsGoConfigData }) {
  const { state, pending, onSubmit } = useAdminForm(saveLetsGoConfig);
  const nameOf = (host: string) => DEFAULT_APPS.find((a) => a.host === host)?.name ?? host;

  return (
    <form onSubmit={onSubmit} className={styles.cardForm}>
      <fieldset className={styles.fieldset}>
        <legend>Secciones del inicio</legend>
        <div className={styles.traitGrid}>
          {SECTIONS.map((section) => (
            <label key={section.key} className={styles.check}>
              <input type="checkbox" name={`section-${section.key}`} defaultChecked={config.sections[section.key]} />
              <span><b>{section.title}</b><br /><small>{section.hint}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Recompensas de Lets Go Maps</legend>
        <label className={styles.check}>
          <input type="checkbox" name="rewards-enabled" defaultChecked={config.rewards.enabled} />
          <span><b>Dar monedas y diamantes al manejar</b></span>
        </label>
        <label>Una recompensa cada (metros)
          <input type="number" name="rewards-spacing" min={100} max={10000} step={50} required defaultValue={config.rewards.spacing} />
        </label>
        <label>Un diamante cada (número de recompensas)
          <input type="number" name="rewards-diamond" min={1} max={100} step={1} required defaultValue={config.rewards.diamondEvery} />
        </label>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Radioteléfono</legend>
        <label>Los reportes de voz duran (minutos)
          <input type="number" name="radio-minutes" min={5} max={240} step={5} required defaultValue={config.radio?.reportMinutes ?? 30} />
        </label>
        <p className={styles.smallHint}>Después de este tiempo desaparecen de la sala y del mapa. Por defecto 30 minutos; el audio nunca se guarda.</p>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Soporte</legend>
        <label>WhatsApp del botón de ayuda
          <input type="tel" name="support-whatsapp" required inputMode="numeric" placeholder="573016226348"
            defaultValue={config.support?.whatsapp ?? "573016226348"} />
        </label>
        <p className={styles.smallHint}>Con el indicativo del país y sin «+» (ej. 573016226348). El botón verde del inicio de la app abre un chat de WhatsApp con este número.</p>
        <label>Correo de soporte y sugerencias
          <input type="email" name="support-email" required placeholder="mauricio.campos.oviedo@gmail.com"
            defaultValue={config.support?.email ?? "mauricio.campos.oviedo@gmail.com"} />
        </label>
        <p className={styles.smallHint}>Lo abre «Soporte y sugerencias» en Configuración de la app.</p>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Apps</legend>
        <p className={styles.smallHint}>Desactivada, la app desaparece del inicio y de CarPlay para todos. Si no subes icono, se usa el oficial del App Store.</p>
        <div className={styles.gameGrid}>
          {config.apps.map((app, i) => (
            <div key={app.host} className={styles.itemRow}>
              <input type="hidden" name="app-host" value={app.host} />
              <label className={styles.check}>
                <input type="checkbox" name={`app-${i}-enabled`} defaultChecked={app.enabled} />
                <span><b>{nameOf(app.host)}</b> <small>{app.host}</small></span>
              </label>
              <ImageField name={`app-${i}-icon`} label="Icono" hint={ICON_HINT} initial={app.icon || null}
                prefix={`letsgo/apps/${app.host}`} ratio="1 / 1" maxWidth={140} />
            </div>
          ))}
        </div>
        <label>Agregar otro dominio (opcional)
          <input name="app-new" placeholder="netflix.com" maxLength={80} />
        </label>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Iconos de secciones</legend>
        <div className={styles.gameGrid}>
          {SECTION_ICONS.map((section) => (
            <div key={section.key} className={styles.itemRow}>
              <ImageField name={`icon-${section.key}`} label={section.title} hint={ICON_HINT}
                initial={config.icons[section.key] || null} prefix={`letsgo/sections/${section.key}`} ratio="1 / 1" maxWidth={140} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Iconos de juegos</legend>
        <p className={styles.smallHint}>Si no subes icono, el juego usa su ilustración original.</p>
        <div className={styles.gameGrid}>
          {GAMES.map((game) => (
            <div key={game.key} className={styles.itemRow}>
              <ImageField name={`game-${game.key}`} label={game.title} hint={ICON_HINT}
                initial={config.games?.[game.key] || null} prefix={`letsgo/games/${game.key}`} ratio="1 / 1" maxWidth={120} />
            </div>
          ))}
        </div>
      </fieldset>

      <footer className={styles.stickyBar}>
        <span className={styles.smallHint}>Los cambios llegan a todos los iPhone sin publicar otra versión.</span>
        <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar y publicar"}</button>
      </footer>
      {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>}
    </form>
  );
}
