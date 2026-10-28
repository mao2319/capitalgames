"use server";

import { revalidateTag, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import { PRODUCTS_TAG } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok: boolean; message: string };

// ---------------------------------------------------------------- sesión
export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: z.email(), password: z.string().min(1) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, message: "Escribe tu correo y tu clave." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Mismo mensaje para clave errónea o usuario inexistente: no revela cuál falló.
  if (error) return { ok: false, message: "Correo o clave incorrectos." };
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------- productos
const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || /^https?:\/\/[^\s]+$/i.test(v), "El enlace debe empezar por https:// (o http://).");

const productSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(120),
  tagline_es: z.string().trim().max(200),
  tagline_en: z.string().trim().max(200),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "El color debe ser tipo #RRGGBB."),
  site_url: optionalUrl,
  status: z.enum(["draft", "published"]),
  sort_order: z.coerce.number().int().min(0).max(9999),
});

export async function updateProduct(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();

  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { id, ...fields } = parsed.data;
  const { error } = await supabase.from("products").update(fields).eq("id", id);
  if (error) return { ok: false, message: "No se pudo guardar. Revisa los datos e inténtalo de nuevo." };

  // El sitio público guarda los productos en caché: se invalida para que el cambio se vea de inmediato.
  updateTag(PRODUCTS_TAG);
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

/** Por si se invoca desde un contexto que no es una acción (p. ej. una ruta); no se usa en el panel. */
export async function refreshProducts() {
  await requireStaff();
  revalidateTag(PRODUCTS_TAG, "max");
}
