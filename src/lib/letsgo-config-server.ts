import { cacheLife, cacheTag } from "next/cache";
import { withDefaults, type LetsGoConfigData } from "@/lib/letsgo-config";
import { createPublicClient } from "@/lib/supabase/public";

/** Etiqueta de caché: se invalida al guardar en /admin/letsgo/configuracion. */
export const LETSGO_CONFIG_TAG = "letsgo-config";

export type StoredConfig = { version: number; data: LetsGoConfigData; updatedAt: string | null };

/** Configuración actual (con valores por defecto si aún no se ha guardado o falta la migración 0019). */
export async function getLetsGoConfig(): Promise<StoredConfig> {
  "use cache";
  cacheTag(LETSGO_CONFIG_TAG);
  cacheLife("minutes");
  try {
    const { data, error } = await createPublicClient().from("letsgo_config").select("version,data,updated_at").eq("id", 1).maybeSingle();
    if (!error && data) {
      return { version: data.version as number, data: withDefaults(data.data), updatedAt: data.updated_at as string };
    }
  } catch {
    // Sin conexión o sin la migración: valores por defecto.
  }
  return { version: 1, data: withDefaults({}), updatedAt: null };
}
