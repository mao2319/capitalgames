"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import type { FormState } from "./actions";

const uuid = z.uuid();
const done = (message: string): FormState => {
  revalidatePath("/admin/letsgo/proveedores");
  return { ok: true, message };
};

/** Da de baja a un proveedor de servicios de ayuda: deja de ver y tomar solicitudes (registro abierto, control posterior). */
export async function revokeProvider(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("provider"));
  if (!id.success) return { ok: false, message: "Proveedor no válido." };
  const { error } = await supabase.from("letsgo_providers").update({ revoked: true, on_duty: false }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo dar de baja. ¿Ya se aplicó la migración 0030?" };
  // Las solicitudes que tenía tomadas vuelven a quedar libres para otro proveedor.
  await supabase.from("letsgo_pins").update({ provider_id: null, provider_at: null }).eq("provider_id", id.data);
  return done("Proveedor dado de baja. Sus servicios tomados quedaron libres.");
}

/** Reactiva a un proveedor dado de baja (vuelve fuera de servicio; él decide cuándo activarse). */
export async function restoreProvider(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("provider"));
  if (!id.success) return { ok: false, message: "Proveedor no válido." };
  const { error } = await supabase.from("letsgo_providers").update({ revoked: false }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo reactivar." };
  return done("Proveedor reactivado.");
}
