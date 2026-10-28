"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin";
import { CLIENTS_TAG } from "@/lib/clients";
import type { FormState } from "./actions";

const emptyToNull = (v: string) => (v === "" ? null : v);

// Logo: solo la carpeta clients/ del bucket "media" y sin "..".
const logoPath = z
  .string()
  .trim()
  .transform(emptyToNull)
  .refine((v) => v === null || (/^clients\/[A-Za-z0-9._/-]+$/.test(v) && !v.includes("..")), "Logo no válido.");
const website = z
  .string()
  .trim()
  .max(500)
  .transform(emptyToNull)
  .refine((v) => v === null || /^https?:\/\/[^\s]+$/i.test(v), "La página web debe empezar por https://.");

const fields = {
  name: z.string().trim().min(1, "Escribe el nombre del cliente.").max(120),
  logo_path: logoPath,
  review_es: z.string().trim().min(1, "Escribe la reseña en español.").max(600),
  review_en: z.string().trim().max(600).transform(emptyToNull),
  url: website,
  status: z.enum(["draft", "published"]),
  sort_order: z.coerce.number().int().min(0).max(9999),
};

type Supabase = Awaited<ReturnType<typeof requireStaff>>["supabase"];
/** Borra de Storage los logos que ya no se usan (mejor esfuerzo). */
async function removeLogos(supabase: Supabase, paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p && p.startsWith("clients/"));
  if (list.length) await supabase.storage.from("media").remove(list);
}

export async function createClientRecord(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object(fields).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await supabase.from("clients").insert(parsed.data);
  if (error) return { ok: false, message: "No se pudo crear el cliente. Revisa los datos e inténtalo de nuevo." };
  updateTag(CLIENTS_TAG);
  return { ok: true, message: "Cliente creado. Ya aparece en el sitio si está publicado.", nonce: Date.now() };
}

export async function updateClientRecord(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid(), ...fields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { id, ...rest } = parsed.data;
  const { data: before } = await supabase.from("clients").select("logo_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("clients").update(rest).eq("id", id);
  if (error) return { ok: false, message: "No se pudo guardar. Revisa los datos e inténtalo de nuevo." };

  await removeLogos(supabase, [before?.logo_path !== rest.logo_path ? before?.logo_path : null]);
  updateTag(CLIENTS_TAG);
  return { ok: true, message: "Guardado. Ya se ve en el sitio." };
}

export async function deleteClientRecord(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const parsed = z.object({ id: z.uuid() }).safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, message: "Cliente no válido." };

  const { data: before } = await supabase.from("clients").select("logo_path").eq("id", parsed.data.id).maybeSingle();
  const { data, error } = await supabase.from("clients").delete().eq("id", parsed.data.id).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar el cliente." };

  await removeLogos(supabase, [before?.logo_path]);
  updateTag(CLIENTS_TAG);
  return { ok: true, message: "Cliente eliminado." };
}
