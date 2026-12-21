"use server";

import { updateTag } from "next/cache";
import { requireStaff } from "@/lib/admin";
import { configSchema, GAMES, SECTION_ICONS, SECTIONS } from "@/lib/letsgo-config";
import { LETSGO_CONFIG_TAG } from "@/lib/letsgo-config-server";
import type { FormState } from "./actions";

/** Guarda secciones, apps e iconos de Lets Go MyCar como una versión nueva (la app la descarga sola). */
export async function saveLetsGoConfig(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const text = (key: string) => String(formData.get(key) ?? "").trim();

  const sections = Object.fromEntries(SECTIONS.map((s) => [s.key, formData.get(`section-${s.key}`) !== null]));
  const hosts = formData.getAll("app-host").map(String);
  const apps = hosts.map((host, i) => ({
    host,
    enabled: formData.get(`app-${i}-enabled`) !== null,
    icon: text(`app-${i}-icon`),
  }));
  const extra = text("app-new").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  if (extra && !apps.some((a) => a.host === extra)) apps.push({ host: extra, enabled: true, icon: "" });
  const icons = Object.fromEntries(SECTION_ICONS.map((s) => [s.key, text(`icon-${s.key}`)]));
  const games = Object.fromEntries(GAMES.map((g) => [g.key, text(`game-${g.key}`)]).filter(([, v]) => v));

  const rewards = {
    enabled: formData.get("rewards-enabled") !== null,
    spacing: Number(text("rewards-spacing") || NaN),
    diamondEvery: Number(text("rewards-diamond") || NaN),
  };

  const radio = { reportMinutes: Number(text("radio-minutes") || NaN) };
  const support = { whatsapp: text("support-whatsapp"), email: text("support-email") };

  const parsed = configSchema.safeParse({ sections, apps, icons, games, rewards, radio, support });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { data: current, error: readError } = await supabase.from("letsgo_config").select("version, data").eq("id", 1).maybeSingle();
  if (readError) return { ok: false, message: "No se pudo leer la configuración. ¿Ya se aplicó la migración 0019_letsgo_config.sql?" };
  const version = ((current?.version as number | undefined) ?? 1) + 1;
  // Se mezcla con lo guardado: se conservan las claves que este formulario no maneja
  // (por ejemplo radio.roomDays, que se edita en «Salas de radio»).
  const previous = (current?.data ?? {}) as Record<string, unknown>;
  const previousRadio = (previous.radio ?? {}) as Record<string, unknown>;
  const data = { ...previous, ...parsed.data, radio: { ...previousRadio, ...(parsed.data.radio ?? {}) } };
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("letsgo_config").upsert({ id: 1, version, data, updated_by: user?.id ?? null }, { onConflict: "id" });
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo." };

  updateTag(LETSGO_CONFIG_TAG);
  return { ok: true, message: `Guardado (versión ${version}). Los iPhone lo aplican al abrir la app o al tocar «Actualizar contenido de juegos».` };
}
