"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import { PAGE_FIELDS, PAGE_PREFIX, PAGES_TAG } from "@/lib/pages";
import { POSTS_TAG } from "@/lib/posts";
import type { FormState } from "./actions";

const emptyToNull = (v: string) => (v === "" ? null : v);
const KEY = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)?$/;
const MAX = { title: 120, description: 320, body: 20000 };

/** Guarda el SEO y el texto de una página (solo administradores). Lo vacío vuelve al texto por defecto. */
export async function savePage(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: "Solo un administrador puede cambiar esto." };
  const key = String(formData.get("key") ?? "");
  if (!KEY.test(key)) return { ok: false, message: "Página no válida." };

  const value: Record<string, unknown> = { noindex: formData.get("noindex") !== null };
  for (const f of PAGE_FIELDS) for (const l of ["es", "en"]) {
    const parsed = z.string().trim().max(MAX[f]).safeParse(String(formData.get(`${f}_${l}`) ?? ""));
    if (!parsed.success) return { ok: false, message: "Un texto es demasiado largo." };
    value[`${f}_${l}`] = parsed.data;
  }
  const { error } = await supabase.from("site_settings").upsert({ key: PAGE_PREFIX + key, value }, { onConflict: "key" });
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo." };
  updateTag(PAGES_TAG);
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

// ---------------------------------------------------------------- blog
const text = (max: number) => z.string().trim().max(max).transform(emptyToNull);
const postFields = {
  title_es: z.string().trim().min(1, "Escribe el título en español.").max(140),
  title_en: text(140),
  excerpt_es: z.string().trim().min(1, "Escribe el resumen en español.").max(320),
  excerpt_en: text(320),
  body_es: z.string().trim().min(1, "Escribe el artículo en español.").max(40000),
  body_en: text(40000),
  tags: z.string().max(300).transform((v) => v.split(",").map((t) => t.trim()).filter(Boolean)),
  // Fecha sin hora: se toma el inicio del día en Bogotá.
  published_at: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Fecha no válida.").transform((v) => (v ? `${v}T00:00:00-05:00` : null)),
  status: z.enum(["draft", "published"]),
};
const slug = z.string().trim().toLowerCase().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El identificador usa solo letras minúsculas, números y guiones.");
const dated = <T extends { status: string; published_at: string | null }>(p: T): T =>
  p.status === "published" && !p.published_at ? { ...p, published_at: new Date().toISOString() } : p;

export async function createPost(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ slug, ...postFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { error } = await supabase.from("posts").insert(dated(parsed.data));
  if (error) return { ok: false, message: error.code === "23505" ? "Ya existe un artículo con ese identificador." : "No se pudo crear el artículo." };
  updateTag(POSTS_TAG);
  return { ok: true, message: "Artículo creado.", nonce: Date.now() };
}

export async function updatePost(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid(), ...postFields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...rest } = parsed.data;
  const { data, error } = await supabase.from("posts").update(dated(rest)).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo guardar." };
  updateTag(POSTS_TAG);
  return { ok: true, message: "Guardado." };
}

export async function deletePost(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "Artículo no válido." };
  const { data, error } = await supabase.from("posts").delete().eq("id", parsed.data.id).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar el artículo." };
  updateTag(POSTS_TAG);
  return { ok: true, message: "Artículo eliminado." };
}
