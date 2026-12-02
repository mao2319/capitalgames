"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { COMPANY_SECTION, EDITABLE_SECTIONS, MAX_STEPS, SECTION_IDS, type Field } from "@/content/editable";
import { requireStaff } from "@/lib/admin";
import { SETTINGS_TAG } from "@/lib/settings";
import type { FormState } from "./actions";

const NOT_ADMIN: FormState = { ok: false, message: "Solo un administrador puede cambiar esto." };

const LINK = /^(https?:\/\/|mailto:|tel:|#)[^\s]*$/i;
const IMAGE = /^(site|products|clients)\/[A-Za-z0-9._/-]+$/;

/** Validación de un campo según su tipo. Los vacíos se aceptan: el sitio usa entonces su valor por defecto. */
function validator(f: Field) {
  const base = z.string().trim().max(f.max);
  switch (f.kind) {
    case "link": return base.refine((v) => v === "" || LINK.test(v), `${f.label}: debe empezar por https://, mailto:, tel: o #.`);
    case "image": return base.refine((v) => v === "" || (IMAGE.test(v) && !v.includes("..")), `${f.label}: imagen no válida.`);
    case "digits": return base.refine((v) => v === "" || /^\d{8,15}$/.test(v), `${f.label}: usa solo números, con indicativo (8 a 15 dígitos).`);
    case "email": return base.refine((v) => v === "" || z.email().safeParse(v).success, `${f.label}: correo no válido.`);
    default: return base;
  }
}

const stepSchema = z.array(
  z.object({
    title_es: z.string().trim().max(60), title_en: z.string().trim().max(60),
    text_es: z.string().trim().max(160), text_en: z.string().trim().max(160),
  }),
).min(1, "Deja al menos un paso.").max(MAX_STEPS, `Máximo ${MAX_STEPS} pasos.`);

type Supabase = Awaited<ReturnType<typeof requireStaff>>["supabase"];

/** Guarda los campos de una sección del inicio en site_settings (solo administradores). */
export async function saveContent(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;

  const def = [...EDITABLE_SECTIONS, COMPANY_SECTION].find((s) => s.key === formData.get("section"));
  if (!def) return { ok: false, message: "Sección no válida." };

  // Se arma el valor campo por campo; lo que no se toca se conserva.
  const value: Record<string, unknown> = {};
  for (const f of def.fields) {
    if (f.kind === "toggle") { value[f.key] = formData.get(f.key) !== null; continue; }
    const keys = f.bilingual ? [`${f.key}_es`, `${f.key}_en`] : [f.key];
    for (const k of keys) {
      const parsed = validator(f).safeParse(String(formData.get(k) ?? ""));
      if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
      value[k] = parsed.data;
    }
  }
  if (def.steps) {
    let raw: unknown;
    try { raw = JSON.parse(String(formData.get("steps") ?? "[]")); } catch { raw = null; }
    const parsed = stepSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
    if (parsed.data.some((s) => !s.title_es || !s.title_en)) return { ok: false, message: "Cada paso necesita título en español y en inglés." };
    value.steps = parsed.data;
  }

  const { data: current } = await supabase.from("site_settings").select("value").eq("key", def.key).maybeSingle();
  const before = (current?.value ?? {}) as Record<string, unknown>;
  const { error } = await supabase.from("site_settings").upsert({ key: def.key, value: { ...before, ...value } }, { onConflict: "key" });
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo." };

  // Las imágenes reemplazadas o quitadas se borran del almacenamiento (mejor esfuerzo).
  await removeReplaced(supabase, before, value, def.fields);

  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

async function removeReplaced(supabase: Supabase, before: Record<string, unknown>, after: Record<string, unknown>, fields: Field[]) {
  const stale = fields
    .filter((f) => f.kind === "image")
    .map((f) => [before[f.key], after[f.key]] as const)
    .filter(([a, b]) => typeof a === "string" && a.startsWith("site/") && a !== b)
    .map(([a]) => a as string);
  if (stale.length) await supabase.storage.from("media").remove(stale);
}

// ---------------------------------------------------------------- orden y visibilidad de las secciones
export async function saveLayout(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;

  const ids = z.enum(SECTION_IDS);
  const parsed = z
    .object({ order: z.array(ids), hidden: z.array(ids) })
    .safeParse({
      order: safeJson(formData.get("order")),
      hidden: safeJson(formData.get("hidden")),
    });
  if (!parsed.success || new Set(parsed.data.order).size !== SECTION_IDS.length) {
    return { ok: false, message: "El orden no es válido. Recarga la página e inténtalo de nuevo." };
  }

  const { error } = await supabase.from("site_settings").upsert({ key: "layout", value: parsed.data }, { onConflict: "key" });
  if (error) return { ok: false, message: "No se pudo guardar el orden." };
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Orden guardado. Ya se ve en el sitio." };
}

function safeJson(v: FormDataEntryValue | null): unknown {
  try { return JSON.parse(String(v ?? "[]")); } catch { return null; }
}
