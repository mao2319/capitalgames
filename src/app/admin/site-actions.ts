"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { PAD_BUTTONS } from "@/content/catalog";
import { MAX_SOCIALS } from "@/content/editable";
import { requireStaff } from "@/lib/admin";
import { PRODUCTS_TAG } from "@/lib/products";
import { SETTINGS_TAG } from "@/lib/settings";
import type { FormState } from "./actions";

const NOT_ADMIN: FormState = { ok: false, message: "Solo un administrador puede cambiar esto." };

// ---------------------------------------------------------------- control remoto
/** A qué producto abre cada botón del control del inicio (START, A, B, X, Y). */
export async function savePad(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();

  const rows = PAD_BUTTONS.map((button) => {
    const raw = String(formData.get(button) ?? "");
    return { button, product_id: raw === "" ? null : raw };
  });
  if (rows.some((r) => r.product_id !== null && !z.uuid().safeParse(r.product_id).success)) {
    return { ok: false, message: "Producto no válido." };
  }
  const chosen = rows.map((r) => r.product_id).filter(Boolean);
  if (new Set(chosen).size !== chosen.length) {
    return { ok: false, message: "Un producto no puede estar en dos botones a la vez." };
  }

  const { error } = await supabase.from("pad_buttons").upsert(rows, { onConflict: "button" });
  if (error) return { ok: false, message: "No se pudo guardar el control." };

  updateTag(PRODUCTS_TAG);
  return { ok: true, message: "Control guardado. Ya se ve en el inicio." };
}

// ---------------------------------------------------------------- ajustes del sitio (solo administradores)
const text = (max: number) => z.string().trim().max(max);

async function saveSetting(key: string, value: Record<string, unknown>): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;

  // Se conservan los campos que el formulario no toca (por ejemplo otras claves ya guardadas).
  const { data: current } = await supabase.from("site_settings").select("value").eq("key", key).maybeSingle();
  const merged = { ...((current?.value as Record<string, unknown>) ?? {}), ...value };
  const { error } = await supabase.from("site_settings").upsert({ key, value: merged }, { onConflict: "key" });
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo." };

  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

/** Lista de redes sociales: nombre y enlace de cada una (hasta MAX_SOCIALS). Una lista vacía quita todas las redes. */
export async function saveSocial(_: FormState, formData: FormData): Promise<FormState> {
  let raw: unknown;
  try { raw = JSON.parse(String(formData.get("items") ?? "[]")); } catch { raw = null; }

  const parsed = z
    .array(
      z.object({
        name: z.string().trim().min(1, "Cada red necesita un nombre.").max(30, "El nombre de la red es muy largo."),
        url: z.string().trim().max(300).refine((v) => /^https?:\/\/[^\s]+$/i.test(v), "El enlace de cada red debe empezar por https://."),
      }),
    )
    .max(MAX_SOCIALS, `Máximo ${MAX_SOCIALS} redes.`)
    .safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  return saveSetting("social", { items: parsed.data });
}

export async function saveServicesSection(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ title_es: text(80), title_en: text(80), lead_es: text(240), lead_en: text(240) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  return saveSetting("services_section", parsed.data);
}
