"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import { SERVICES_TAG } from "@/lib/services";
import type { FormState } from "./actions";

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El identificador usa solo letras minúsculas, números y guiones (ej. mi-servicio).");
const status = z.enum(["draft", "published"]);
const order = z.coerce.number().int().min(0).max(9999);

const categoryFields = {
  name_es: z.string().trim().min(1, "Escribe el nombre en español.").max(80),
  name_en: z.string().trim().min(1, "Escribe el nombre en inglés.").max(80),
  description_es: z.string().trim().max(300),
  description_en: z.string().trim().max(300),
  sort_order: order,
  status,
};
const serviceFields = {
  category_id: z.uuid("Elige una categoría."),
  name_es: z.string().trim().min(1, "Escribe el nombre en español.").max(120),
  name_en: z.string().trim().min(1, "Escribe el nombre en inglés.").max(120),
  sort_order: order,
  status,
};

const refresh = () => updateTag(SERVICES_TAG);

// ---------------------------------------------------------------- categorías de "Lo que construimos"
export async function createServiceCategory(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ slug, ...categoryFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await supabase.from("categories").insert({ ...parsed.data, kind: "service" });
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Ya existe una categoría con ese identificador. Usa otro." : "No se pudo crear la categoría." };
  }
  refresh();
  return { ok: true, message: "Categoría creada." };
}

export async function updateServiceCategory(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid(), ...categoryFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { id, ...rest } = parsed.data;
  const { error } = await supabase.from("categories").update(rest).eq("id", id).eq("kind", "service");
  if (error) return { ok: false, message: "No se pudo guardar la categoría." };
  refresh();
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

export async function deleteServiceCategory(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "Categoría no válida." };

  // No se borra una categoría con servicios: quedarían sin grupo y desaparecerían del inicio.
  const { count } = await supabase.from("services").select("*", { count: "exact", head: true }).eq("category_id", parsed.data.id);
  if (count) return { ok: false, message: `Esta categoría tiene ${count} servicio${count === 1 ? "" : "s"}. Muévelos o elimínalos primero.` };

  const { data, error } = await supabase.from("categories").delete().eq("id", parsed.data.id).eq("kind", "service").select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar la categoría." };
  refresh();
  return { ok: true, message: "Categoría eliminada." };
}

// ---------------------------------------------------------------- servicios
export async function createService(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ slug, ...serviceFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await supabase.from("services").insert(parsed.data);
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Ya existe un servicio con ese identificador. Usa otro." : "No se pudo crear el servicio." };
  }
  refresh();
  return { ok: true, message: "Servicio creado." };
}

export async function updateService(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid(), ...serviceFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { id, ...rest } = parsed.data;
  const { error } = await supabase.from("services").update(rest).eq("id", id);
  if (error) return { ok: false, message: "No se pudo guardar el servicio." };
  refresh();
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

export async function deleteService(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "Servicio no válido." };

  const { data, error } = await supabase.from("services").delete().eq("id", parsed.data.id).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar el servicio." };
  refresh();
  return { ok: true, message: "Servicio eliminado." };
}
