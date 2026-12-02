import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { getLetsGoConfig } from "@/lib/letsgo-config-server";
import { ConfigForm } from "./ConfigForm";
import styles from "../../../admin.module.css";

export const metadata = { title: "Lets Go MyCar · Secciones, apps e iconos" };

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

/** Activa o desactiva secciones y apps, y cambia iconos de la app Lets Go MyCar para todos los usuarios. */
export default async function LetsGoConfigPage() {
  await requireStaff();
  const { version, data, updatedAt } = await getLetsGoConfig();
  return (
    <>
      <p className={styles.smallHint}><Link href="/admin/letsgo">← Lets Go MyCar</Link></p>
      <h1>Secciones, apps e iconos</h1>
      <p className={styles.hint}>
        Lo que guardes aquí llega a todos los iPhone con Lets Go MyCar sin publicar otra versión: la app lo descarga al abrirse
        (y con «Actualizar contenido de juegos»). Versión {version}
        {updatedAt ? ` · guardada ${dateFormat.format(new Date(updatedAt))}` : " · valores por defecto"}.
      </p>
      <p className={styles.smallHint}>
        La app consulta <code>/api/letsgo/config.json</code> ·{" "}
        <a href="/api/letsgo/config.json" target="_blank" rel="noreferrer">ver configuración publicada</a>
      </p>
      <ConfigForm key={version} config={data} />
    </>
  );
}
