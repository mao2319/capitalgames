import type { NextRequest } from "next/server";
import { getKnowledge, serialize, sha256 } from "@/lib/letsgo";
import { GAME_NAMES, isGameName } from "@/lib/letsgo-schema";

/**
 * API pública (solo lectura) de la base de conocimiento de los juegos de la app iOS "Lets Go MyCar".
 *   GET /api/letsgo/knowledge/manifest.json → versiones, URL y sha256 de cada archivo
 *   GET /api/letsgo/knowledge/<juego>.json  → contenido del juego
 * Contrato: docs/LETSGO_KNOWLEDGE.md (y docs/KNOWLEDGE_API.md en el repositorio de la app).
 */

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
  "Access-Control-Allow-Origin": "*",
};

export async function GET(request: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const docs = await getKnowledge();

  if (file === "manifest.json") {
    const base = `${request.nextUrl.origin}/api/letsgo/knowledge`;
    const files = Object.fromEntries(
      GAME_NAMES.map((name) => [name, { version: docs[name].version, url: `${base}/${name}.json`, sha256: sha256(serialize(docs[name])) }]),
    );
    const updatedAt = GAME_NAMES.map((n) => docs[n].updatedAt).filter(Boolean).sort().at(-1) ?? null;
    return new Response(JSON.stringify({ schema: 1, updatedAt, files }), { headers: HEADERS });
  }

  const name = file.endsWith(".json") ? file.slice(0, -5) : "";
  if (!isGameName(name)) {
    return new Response(JSON.stringify({ error: "No existe ese archivo." }), { status: 404, headers: HEADERS });
  }
  return new Response(serialize(docs[name]), { headers: HEADERS });
}
