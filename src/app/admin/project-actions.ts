"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROJECT_STATUS, ROW_LISTS, STACK_KEYS, type RowListKey } from "@/content/stack";
import { requireStaff } from "@/lib/admin";
import type { FormState } from "./actions";

const NOT_ADMIN: FormState = { ok: false, message: "Solo un administrador puede ver y cambiar las fichas de proyecto." };

const emptyToNull = (v: string) => (v === "" ? null : v);
const optionalText = (max: number) => z.string().trim().max(max).transform(emptyToNull);
const optionalUrl = (max: number, msg: string) =>
  z.string().trim().max(max).transform(emptyToNull).refine((v) => v === null || /^https?:\/\/[^\s]+$/i.test(v), msg);

/** Texto que viaja como JSON en un campo oculto (listas de etiquetas o de filas). */
const json = (value: FormDataEntryValue | null) => {
  try { return JSON.parse(String(value ?? "[]")); } catch { return null; }
};

const tags = z.array(z.string().trim().min(1).max(40)).max(20).transform((l) => [...new Set(l)]);

function rowsSchema(key: RowListKey) {
  const cols = ROW_LISTS[key].cols;
  const shape = Object.fromEntries(cols.map((c) => [c.key, z.string().trim().max(c.max)]));
  return z
    .array(z.object(shape))
    .max(40)
    // Una fila sin su campo principal se descarta (se añadió pero no se llenó).
    .transform((rows) => rows.filter((r) => r[cols[0].key] !== ""))
    .superRefine((rows, ctx) => {
      cols.forEach((c) => {
        if ("url" in c && c.url && rows.some((r) => r[c.key] !== "" && !/^https?:\/\/[^\s]+$/i.test(r[c.key]))) {
          ctx.addIssue({ code: "custom", message: `${ROW_LISTS[key].title}: «${c.label}» debe empezar por https://.` });
        }
      });
    });
}

const slugify = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

function parseProject(formData: FormData) {
  const payload: Record<string, unknown> = {
    name: formData.get("name"),
    product_id: formData.get("product_id"),
    status: formData.get("status"),
    summary: formData.get("summary"),
    github_account: formData.get("github_account"),
    repo_url: formData.get("repo_url"),
    production_url: formData.get("production_url"),
    notes: formData.get("notes"),
  };
  for (const k of STACK_KEYS) payload[k] = json(formData.get(k));
  for (const k of Object.keys(ROW_LISTS) as RowListKey[]) payload[k] = json(formData.get(k));

  return z
    .object({
      name: z.string().trim().min(1, "Escribe el nombre del proyecto.").max(80),
      product_id: z.string().trim().transform(emptyToNull).refine((v) => v === null || z.uuid().safeParse(v).success, "Producto no válido."),
      status: z.enum(PROJECT_STATUS.map((s) => s.value) as [string, ...string[]]),
      summary: optionalText(600),
      github_account: optionalText(80),
      repo_url: optionalUrl(300, "El repositorio debe empezar por https://."),
      production_url: optionalUrl(300, "La dirección de producción debe empezar por https://."),
      notes: optionalText(4000),
      ...Object.fromEntries(STACK_KEYS.map((k) => [k, tags])),
      domains: rowsSchema("domains"),
      db_users: rowsSchema("db_users"),
      admin_modules: rowsSchema("admin_modules"),
      admins: rowsSchema("admins"),
    })
    .safeParse(payload);
}

export async function createProject(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;
  const parsed = parseProject(formData);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const slug = slugify(parsed.data.name);
  if (!slug) return { ok: false, message: "El nombre necesita letras o números." };
  const { error } = await supabase.from("projects").insert({ ...parsed.data, slug });
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Ya existe un proyecto con ese nombre." : "No se pudo crear el proyecto. Revisa los datos." };
  }
  revalidatePath("/admin/proyectos");
  return { ok: true, message: "Proyecto creado.", nonce: Date.now() };
}

export async function updateProject(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "Proyecto no válido." };
  const parsed = parseProject(formData);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await supabase.from("projects").update(parsed.data).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo guardar. Revisa los datos e inténtalo de nuevo." };
  revalidatePath("/admin/proyectos");
  return { ok: true, message: "Guardado." };
}

export async function deleteProject(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return NOT_ADMIN;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "Proyecto no válido." };

  const { data, error } = await supabase.from("projects").delete().eq("id", id.data).select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo eliminar el proyecto." };
  revalidatePath("/admin/proyectos");
  return { ok: true, message: "Proyecto eliminado." };
}
