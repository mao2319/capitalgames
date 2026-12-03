import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { getKnowledge } from "@/lib/letsgo";
import { GAME_EMOJI } from "@/lib/letsgo-forms";
import { GAMES, isGameName } from "@/lib/letsgo-schema";
import { Collapsible } from "../../../Collapsible";
import { GameEditor } from "../GameEditor";
import { KnowledgeEditor } from "../KnowledgeEditor";
import { TollImport } from "../TollImport";
import styles from "../../../admin.module.css";

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

/** Formulario organizado de un juego de Lets Go MyCar, con modo avanzado (JSON) para cargas masivas. */
export default async function LetsGoGamePage({ params }: { params: Promise<{ game: string }> }) {
  await requireStaff();
  const { game } = await params;
  if (!isGameName(game)) notFound();

  const doc = (await getKnowledge())[game];
  const { version: _v, ...content } = doc.data as Record<string, unknown> & { version?: number };
  void _v;

  return (
    <>
      <p className={styles.smallHint}><Link href="/admin/letsgo">← Lets Go MyCar</Link></p>
      <h1>{GAME_EMOJI[game]} {GAMES[game].title}</h1>
      <p className={styles.hint}>
        Versión publicada: <b>{doc.version}</b> · {doc.updatedAt ? `publicada ${dateFormat.format(new Date(doc.updatedAt))}` : "contenido original de la app"}.
        Los cambios se guardan al tocar <b>Publicar nueva versión</b>.
      </p>
      <p className={styles.smallHint}>{GAMES[game].guide}</p>

      {game === "tolls" && <TollImport />}

      <GameEditor key={doc.version} name={game} initial={content} />

      <Collapsible title="Modo avanzado (JSON)" summary="Para cargas masivas: pega o descarga todo el contenido del juego.">
        <KnowledgeEditor name={game} initial={JSON.stringify(content, null, 2)} guide={GAMES[game].guide} items={GAMES[game].items} />
      </Collapsible>
    </>
  );
}
