"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PLATFORM_SLUG, SCREEN_TYPES } from "@/content/catalog";
import { requireStaff } from "@/lib/admin";
import { parseFit } from "@/lib/fit";
import { PRODUCTS_TAG } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  ok: boolean;
  message: string;
  /** Cambia en cada éxito de una creación: sirve para reiniciar campos como las imágenes. */
  nonce?: number;
};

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

// Ruta de una imagen dentro del bucket "media": solo la carpeta products/ y sin "..".
const bannerPath = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || (/^products\/[A-Za-z0-9._/-]+$/.test(v) && !v.includes("..")), "Imagen no válida.");

const anyLink = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || /^(https?:\/\/|mailto:|tel:|#)[^\s]*$/i.test(v), "El enlace del banner debe empezar por https://, mailto:, tel: o #.");

// Encuadre de un banner: JSON {zoom, x, y}. Vacío = centrado y relleno.
const fitField = z
  .string()
  .max(200)
  .transform((v, ctx) => {
    if (v.trim() === "") return null;
    try {
      const fit = parseFit(JSON.parse(v));
      if (fit) return fit;
    } catch { /* se informa abajo */ }
    ctx.addIssue({ code: "custom", message: "El encuadre de la imagen no es válido." });
    return z.NEVER;
  });

const fields = {
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(120),
  category_id: z.uuid("Elige una categoría."),
  tagline_es: z.string().trim().max(200),
  tagline_en: z.string().trim().max(200),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "El color debe ser tipo #RRGGBB."),
  site_url: optionalUrl,
  screen: z.enum(SCREEN_TYPES.map((s) => s.value) as [string, ...string[]], "Elige un tipo de pantalla."),
  banner_desktop: bannerPath,
  banner_mobile: bannerPath,
  banner_desktop_fit: fitField,
  banner_mobile_fit: fitField,
  banner_url: anyLink,
  status: z.enum(["draft", "published"]),
  sort_order: z.coerce.number().int().min(0).max(9999),
};

const updateSchema = z.object({ id: z.uuid(), ...fields });
const createSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El identificador usa solo letras minúsculas, números y guiones (ej. mi-producto)."),
  ...fields,
});

// El sitio público guarda los productos en caché: se invalida para que el cambio se vea de inmediato.
const refreshSite = () => updateTag(PRODUCTS_TAG);

type Supabase = Awaited<ReturnType<typeof requireStaff>>["supabase"];
/** Borra de Storage las imágenes que ya no se usan (mejor esfuerzo: si falla, el guardado sigue siendo válido). */
async function removeImages(supabase: Supabase, paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p && (p.startsWith("products/") || p.startsWith("site/")));
  if (list.length) await supabase.storage.from("media").remove(list);
}

export async function updateProduct(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = updateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { id, ...rest } = parsed.data;
  const { data: before } = await supabase.from("products").select("banner_desktop,banner_mobile").eq("id", id).maybeSingle();
  const { error } = await supabase.from("products").update(rest).eq("id", id);
  if (error) return { ok: false, message: "No se pudo guardar. Revisa los datos e inténtalo de nuevo." };

  // Las imágenes reemplazadas o quitadas se eliminan del almacenamiento.
  await removeImages(supabase, [
    before?.banner_desktop !== rest.banner_desktop ? before?.banner_desktop : null,
    before?.banner_mobile !== rest.banner_mobile ? before?.banner_mobile : null,
  ]);

  refreshSite();
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

export async function createProduct(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await supabase.from("products").insert(parsed.data);
  if (error) {
    return {
      ok: false,
      message: error.code === "23505"
        ? "Ya existe un producto con ese identificador. Usa otro."
        : "No se pudo crear el producto. Revisa los datos e inténtalo de nuevo.",
    };
  }

  refreshSite();
  return { ok: true, message: "Producto creado. Ya aparece en el sitio si está publicado.", nonce: Date.now() };
}

export async function deleteProduct(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "Producto no válido." };

  const { data: before } = await supabase.from("products").select("banner_desktop,banner_mobile").eq("id", parsed.data.id).maybeSingle();
  const { data, error } = await supabase.from("products").delete().eq("id", parsed.data.id).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar." };

  await removeImages(supabase, [before?.banner_desktop, before?.banner_mobile]);
  refreshSite();
  return { ok: true, message: "Producto eliminado." };
}

/** Categoría nueva dentro de Plataforma 365 (por ejemplo "Logística"); aparece como grupo en esa sección. */
export async function createProductCategory(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z
    .object({
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El identificador usa solo letras minúsculas, números y guiones."),
      name_es: z.string().trim().min(1, "Escribe el nombre en español.").max(80),
      name_en: z.string().trim().min(1, "Escribe el nombre en inglés.").max(80),
      sort_order: z.coerce.number().int().min(0).max(9999),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { data: parent } = await supabase.from("categories").select("id").eq("slug", PLATFORM_SLUG).maybeSingle();
  if (!parent) return { ok: false, message: "No se encontró el grupo Plataforma 365." };

  const { error } = await supabase.from("categories").insert({ ...parsed.data, kind: "product", parent_id: parent.id });
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Ya existe una categoría con ese identificador." : "No se pudo crear la categoría." };
  }
  refreshSite();
  return { ok: true, message: "Categoría creada. Ya puedes asignarle productos." };
}
