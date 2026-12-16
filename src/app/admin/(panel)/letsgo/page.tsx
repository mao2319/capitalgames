import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { getKnowledge } from "@/lib/letsgo";
import { GAME_EMOJI } from "@/lib/letsgo-forms";
import { GAME_NAMES, GAMES, validateGame } from "@/lib/letsgo-schema";
import styles from "../../admin.module.css";

export const metadata = { title: "Lets Go MyCar" };

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

/** Inicio de la sección Lets Go MyCar: un panel por juego con su contenido publicado. */
export default async function LetsGoPage() {
  await requireStaff();
  const docs = await getKnowledge();

  return (
    <>
      <h1>Lets Go MyCar</h1>
      <p className={styles.hint}>
        Contenido de los juegos de voz de la app iOS <b>Lets Go MyCar</b>, en español e inglés. Entra a un juego para agregar,
        editar o quitar preguntas, palabras, personajes o películas. Al <b>publicar</b>, los iPhone reciben el contenido nuevo en
        máximo 12 horas, sin publicar una versión nueva de la app. Si algo no pasa la validación, no se publica.
      </p>
      <div className={styles.gameGrid}>
        {GAME_NAMES.map((name) => {
          const doc = docs[name];
          const check = validateGame(name, { ...doc.data, version: doc.version });
          return (
            <Link key={name} href={`/admin/letsgo/${name}`} className={styles.gameCard}>
              <span className={styles.gameEmoji} aria-hidden="true">{GAME_EMOJI[name]}</span>
              <span className={styles.gameTitle}>{GAMES[name].title}</span>
              <span className={styles.gameCount}>{check.ok ? check.count : 0} {GAMES[name].items}</span>
              <span className={styles.smallHint}>
                Versión {doc.version} · {doc.updatedAt ? `publicada ${dateFormat.format(new Date(doc.updatedAt))}` : "contenido original"}
              </span>
            </Link>
          );
        })}
      </div>
      <h2>Lets Go Maps</h2>
      <div className={styles.gameGrid}>
        <Link href="/admin/letsgo/configuracion" className={styles.gameCard}>
          <span className={styles.gameEmoji} aria-hidden="true">🧩</span>
          <span className={styles.gameTitle}>Secciones, apps e iconos</span>
          <span className={styles.smallHint}>Activar o desactivar secciones y apps, y cambiar los iconos de apps, navegación, radio, karaoke y juegos.</span>
        </Link>
        <Link href="/admin/letsgo/moderacion" className={styles.gameCard}>
          <span className={styles.gameEmoji} aria-hidden="true">🛡️</span>
          <span className={styles.gameTitle}>Moderación de la comunidad</span>
          <span className={styles.smallHint}>Mensajes, notas de voz y reportes en la vía reportados por los conductores, expulsiones y palabras bloqueadas.</span>
        </Link>
        <Link href="/admin/letsgo/proveedores" className={styles.gameCard}>
          <span className={styles.gameEmoji} aria-hidden="true">🛻</span>
          <span className={styles.gameTitle}>Proveedores de servicio</span>
          <span className={styles.smallHint}>Grúas, ambulancias, policía y talleres registrados, solicitudes de servicio activas y bajas.</span>
        </Link>
        <Link href="/admin/letsgo/salas" className={styles.gameCard}>
          <span className={styles.gameEmoji} aria-hidden="true">📻</span>
          <span className={styles.gameTitle}>Salas de radio</span>
          <span className={styles.smallHint}>Salas privadas de empresas y flotas: miembros, administrador y su licencia, y días de vencimiento.</span>
        </Link>
      </div>
      <p className={styles.smallHint}>
        La app consulta <code>/api/letsgo/knowledge/manifest.json</code> ·{" "}
        <a href="/api/letsgo/knowledge/manifest.json" target="_blank" rel="noreferrer">ver manifiesto</a>
      </p>
    </>
  );
}
