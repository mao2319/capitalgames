"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import { LETSGO_CONFIG_TAG } from "@/lib/letsgo-config-server";
import type { FormState } from "./actions";

const uuid = z.uuid();
const days = z.coerce.number({ error: "Escribe cuántos días dura una sala." }).int().min(1, "Mínimo 1 día.").max(365, "Máximo 365 días.");

/**
 * Días que dura una sala privada antes de vencer (radio.roomDays en la configuración de la app).
 * Aplica a las salas nuevas y a las renovaciones; las vigentes conservan su fecha.
 */
export async function saveRoomDays(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = days.safeParse(formData.get("days"));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { data: current, error: readError } = await supabase.from("letsgo_config").select("version, data").eq("id", 1).maybeSingle();
  if (readError) return { ok: false, message: "No se pudo leer la configuración." };
  const previous = (current?.data ?? {}) as Record<string, unknown>;
  const radio = { ...((previous.radio ?? {}) as Record<string, unknown>), roomDays: parsed.data };
  const version = ((current?.version as number | undefined) ?? 1) + 1;
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("letsgo_config")
    .upsert({ id: 1, version, data: { ...previous, radio }, updated_by: user?.id ?? null }, { onConflict: "id" });
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo." };

  updateTag(LETSGO_CONFIG_TAG);
  revalidatePath("/admin/letsgo/salas");
  return { ok: true, message: `Listo: las salas nuevas y las renovaciones duran ${parsed.data} ${parsed.data === 1 ? "día" : "días"}.` };
}

/** Cierra una sala (por ejemplo, por abuso): sus miembros quedan fuera y el código deja de funcionar. */
export async function closeRoomAsStaff(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("room"));
  if (!id.success) return { ok: false, message: "Sala no válida." };
  const { error } = await supabase.from("letsgo_radio_rooms").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo cerrar la sala. ¿Ya se aplicó la migración 0031?" };
  revalidatePath("/admin/letsgo/salas");
  return { ok: true, message: "Sala cerrada." };
}
