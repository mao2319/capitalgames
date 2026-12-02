import { createHash } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { GAME_NAMES, GAMES, type GameName } from "@/lib/letsgo-schema";
import { createPublicClient } from "@/lib/supabase/public";

/** Etiqueta de caché: se invalida al publicar desde /admin/letsgo. */
export const LETSGO_TAG = "letsgo-knowledge";

export type KnowledgeDoc = {
  name: GameName;
  version: number;
  data: Record<string, unknown>;
  updatedAt: string | null;
  /** "db": publicado desde el panel. "default": contenido incluido en el repositorio. */
  source: "db" | "default";
};

type Row = { name: string; version: number; data: Record<string, unknown>; updated_at: string };

/**
 * Contenido actual de cada juego de Lets Go MyCar. Lo publicado en el panel manda; si un juego no tiene fila
 * (o la tabla aún no existe), se usa el contenido por defecto de src/content/letsgo.
 */
export async function getKnowledge(): Promise<Record<GameName, KnowledgeDoc>> {
  "use cache";
  cacheTag(LETSGO_TAG);
  cacheLife("minutes");

  let rows: Row[] = [];
  try {
    const { data, error } = await createPublicClient().from("letsgo_knowledge").select("name,version,data,updated_at");
    if (!error && data) rows = data as Row[];
  } catch {
    // Sin conexión o sin la migración 0017: se sirve el contenido por defecto.
  }

  const out = {} as Record<GameName, KnowledgeDoc>;
  for (const name of GAME_NAMES) {
    const row = rows.find((r) => r.name === name);
    const defaults = GAMES[name].defaults as unknown as Record<string, unknown> & { version: number };
    out[name] = row
      ? { name, version: row.version, data: row.data, updatedAt: row.updated_at, source: "db" }
      : { name, version: defaults.version, data: defaults, updatedAt: null, source: "default" };
  }
  return out;
}

/** Cuerpo exacto que se sirve a la app (el sha256 del manifiesto se calcula sobre este texto). */
export function serialize(doc: KnowledgeDoc): string {
  return JSON.stringify({ ...doc.data, version: doc.version });
}

export function sha256(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
}
