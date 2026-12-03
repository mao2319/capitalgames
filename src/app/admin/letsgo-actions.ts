"use server";

import { updateTag } from "next/cache";
import { requireStaff } from "@/lib/admin";
import { LETSGO_TAG } from "@/lib/letsgo";
import { GAMES, isGameName, validateGame } from "@/lib/letsgo-schema";
import { buildTolls, TOLL_SOURCES, type AniRow, type InviasRow } from "@/lib/letsgo-tolls";
import type { FormState } from "./actions";

/**
 * Publica una nueva versión del contenido de un juego de Lets Go MyCar (equipo: admin o editor).
 * La versión sube sola: así los iPhone saben que deben descargarla. "restore" vuelve al contenido original
 * del repositorio, también como versión nueva (las apps nunca bajan de versión).
 */
export async function publishKnowledge(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();

  const name = formData.get("name");
  if (!isGameName(name)) return { ok: false, message: "Juego no válido." };

  let raw: unknown;
  if (formData.get("mode") === "restore") {
    raw = GAMES[name].defaults;
  } else {
    try {
      raw = JSON.parse(String(formData.get("json") ?? ""));
    } catch {
      return { ok: false, message: "El texto no es un JSON válido: revisa comas, comillas y llaves." };
    }
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, message: "El contenido debe ser un objeto JSON, como en el ejemplo." };
  }

  const { data: current, error: readError } = await supabase.from("letsgo_knowledge").select("version").eq("name", name).maybeSingle();
  if (readError) {
    return { ok: false, message: "No se pudo leer la versión actual. ¿Ya se aplicó la migración 0017_letsgo_knowledge.sql?" };
  }
  const base = (current?.version as number | undefined) ?? (GAMES[name].defaults as { version: number }).version;
  const version = base + 1;

  const result = validateGame(name, { ...(raw as Record<string, unknown>), version });
  if (!result.ok) return { ok: false, message: `No se publicó: ${result.message}` };

  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("letsgo_knowledge")
    .upsert({ name, version, data: result.data, updated_by: user?.id ?? null }, { onConflict: "name" });
  if (error) return { ok: false, message: "No se pudo publicar. Inténtalo de nuevo." };

  updateTag(LETSGO_TAG);
  return {
    ok: true,
    message: `Publicada la versión ${version}: ${result.count} ${GAMES[name].items}. Los iPhone la reciben en máximo 12 horas (o al tocar «Actualizar contenido de juegos»).`,
  };
}

async function openData<T>(url: string): Promise<T[]> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`datos.gov.co ${response.status}`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("datos.gov.co: respuesta inesperada");
  return rows as T[];
}

/** Publica los peajes y tarifas actuales de INVÍAS y ANI (datos.gov.co) para Lets Go Map. */
export async function importTolls(): Promise<FormState> {
  await requireStaff();
  let tolls;
  try {
    const [invias, ani] = await Promise.all([openData<InviasRow>(TOLL_SOURCES.invias), openData<AniRow>(TOLL_SOURCES.ani)]);
    tolls = buildTolls(invias, ani);
  } catch {
    return { ok: false, message: "datos.gov.co no respondió. Inténtalo en unos minutos; la lista publicada no cambió." };
  }
  // Una descarga incompleta no debe reemplazar la lista.
  if (tolls.length < 100) return { ok: false, message: `Solo llegaron ${tolls.length} peajes; no se publicó para no perder la lista actual.` };
  const formData = new FormData();
  formData.set("name", "tolls");
  formData.set("json", JSON.stringify({ tolls }));
  return publishKnowledge({ ok: false, message: "" }, formData);
}
