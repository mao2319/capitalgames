"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import type { FormState } from "./actions";

const uuid = z.uuid();
const done = (message: string): FormState => {
  revalidatePath("/admin/letsgo/moderacion");
  return { ok: true, message };
};

/** Borra una publicación de Lets Go Map (y su nota de voz, si tiene). */
export async function deleteMapPin(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("pin"));
  if (!id.success) return { ok: false, message: "Publicación no válida." };
  const { data: pin } = await supabase.from("letsgo_pins").select("audio_path").eq("id", id.data).maybeSingle();
  if (pin?.audio_path) await supabase.storage.from("letsgo-audio").remove([pin.audio_path as string]);
  const { error } = await supabase.from("letsgo_pins").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo borrar." };
  return done("Publicación eliminada.");
}

/** Restaura una publicación ocultada por reportes y marca los reportes como revisados. */
export async function restoreMapPin(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("pin"));
  if (!id.success) return { ok: false, message: "Publicación no válida." };
  await supabase.from("letsgo_pin_reports").update({ reviewed: true }).eq("pin_id", id.data);
  const { error } = await supabase.from("letsgo_pins").update({ hidden: false }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo restaurar." };
  return done("Publicación restaurada y reportes revisados.");
}

/** Expulsa al autor: no puede volver a publicar ni saludar, y se borran sus publicaciones. */
export async function banMapDriver(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("driver"));
  if (!id.success) return { ok: false, message: "Conductor no válido." };
  const { error } = await supabase.from("letsgo_drivers").update({ banned: true, sharing: false }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo expulsar al conductor." };
  await supabase.from("letsgo_pins").delete().eq("author_id", id.data);
  await supabase.from("letsgo_radio_reports").delete().eq("author_id", id.data);
  await supabase.from("letsgo_direct_messages").delete().eq("from_id", id.data);
  await supabase.from("letsgo_channel_messages").delete().eq("author_id", id.data);
  return done("Conductor expulsado y sus publicaciones eliminadas.");
}

/** Borra un mensaje privado denunciado. */
export async function deleteDirectMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("dm"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  // Nota de voz privada (0032): se borra también el audio.
  const { data: dm } = await supabase.from("letsgo_direct_messages").select("*").eq("id", id.data).maybeSingle();
  const audio = (dm as { audio_path?: string | null } | null)?.audio_path;
  if (audio) await supabase.storage.from("letsgo-audio").remove([audio]);
  const { error } = await supabase.from("letsgo_direct_messages").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo borrar." };
  return done("Mensaje privado eliminado.");
}

/** Restaura un mensaje privado denunciado (vuelve a verlo el destinatario). */
export async function restoreDirectMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("dm"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  await supabase.from("letsgo_direct_message_flags").update({ reviewed: true }).eq("message_id", id.data);
  const { error } = await supabase.from("letsgo_direct_messages").update({ hidden: false, reports: 0 }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo restaurar." };
  return done("Mensaje privado restaurado.");
}

/** Borra un reporte de voz del Radioteléfono. */
export async function deleteRadioReport(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("radio"));
  if (!id.success) return { ok: false, message: "Reporte no válido." };
  const { error } = await supabase.from("letsgo_radio_reports").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo borrar." };
  return done("Reporte de voz eliminado.");
}

/** Restaura un reporte de voz ocultado por denuncias y marca las denuncias como revisadas. */
export async function restoreRadioReport(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("radio"));
  if (!id.success) return { ok: false, message: "Reporte no válido." };
  await supabase.from("letsgo_radio_report_flags").update({ reviewed: true }).eq("report_id", id.data);
  const { error } = await supabase.from("letsgo_radio_reports").update({ hidden: false }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo restaurar." };
  return done("Reporte de voz restaurado.");
}

/** Borra un mensaje del chat de ayuda. */
export async function deleteHelpMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("message"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  const { error } = await supabase.from("letsgo_help_messages").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo borrar." };
  return done("Mensaje eliminado.");
}

/** Restaura un mensaje del chat de ayuda (quita sus reportes). */
export async function restoreHelpMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("message"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  const { error } = await supabase.from("letsgo_help_messages").update({ hidden: false, reports: 0 }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo restaurar." };
  return done("Mensaje restaurado.");
}

const wordSchema = z.string().trim().toLowerCase().min(2).max(40).regex(/^[a-zñáéíóúü]+$/i, "Usa una sola palabra, sin espacios ni símbolos.");

export async function addBlockedWord(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const word = wordSchema.safeParse(String(formData.get("word") ?? ""));
  if (!word.success) return { ok: false, message: word.error.issues[0].message };
  const plain = word.data.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const { error } = await supabase.from("letsgo_blocked_words").upsert({ word: plain });
  if (error) return { ok: false, message: "No se pudo agregar." };
  return done(`«${plain}» bloqueada.`);
}

export async function removeBlockedWord(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const word = String(formData.get("word") ?? "");
  const { error } = await supabase.from("letsgo_blocked_words").delete().eq("word", word);
  if (error) return { ok: false, message: "No se pudo quitar." };
  return done(`«${word}» desbloqueada.`);
}

/** Borra un mensaje denunciado del chat de una sala de la Radio (0033). */
export async function deleteChannelMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("chat"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  const { error } = await supabase.from("letsgo_channel_messages").delete().eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo borrar." };
  return done("Mensaje del chat eliminado.");
}

/** Restaura un mensaje del chat de una sala (vuelve a verse en la sala). */
export async function restoreChannelMessage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const id = uuid.safeParse(formData.get("chat"));
  if (!id.success) return { ok: false, message: "Mensaje no válido." };
  await supabase.from("letsgo_channel_message_flags").delete().eq("message_id", id.data);
  const { error } = await supabase.from("letsgo_channel_messages").update({ hidden: false, reports: 0 }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo restaurar." };
  return done("Mensaje del chat restaurado.");
}
