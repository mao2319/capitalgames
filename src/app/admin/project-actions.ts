"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROJECT_STATUS, ROW_LISTS, STACK_KEYS, type RowListKey } from "@/content/stack";
import { requireStaff } from "@/lib/admin";
import { ACCOUNT_RE, GithubError, listRepos, parseRepoUrl, syncGithub, type GithubData, type GithubRepoItem } from "@/lib/github";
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

/** Repositorios del proyecto: cada uno una dirección de github.com con su etiqueta (Web, Android, iOS…). Sin repetidos. */
const reposSchema = z
  .array(z.object({ url: z.string().trim().max(300), label: z.string().trim().max(40) }))
  .max(12, "Máximo 12 repositorios por proyecto.")
  .transform((rows) => rows.filter((r) => r.url !== ""))
  .superRefine((rows, ctx) => {
    if (rows.some((r) => !parseRepoUrl(r.url))) {
      ctx.addIssue({ code: "custom", message: "Cada repositorio debe ser una dirección de github.com, por ejemplo https://github.com/cuenta/repo." });
    }
    if (new Set(rows.map((r) => r.url.toLowerCase())).size !== rows.length) ctx.addIssue({ code: "custom", message: "Un repositorio está repetido." });
  });

const slugify = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

function parseProject(formData: FormData) {
  const payload: Record<string, unknown> = {
    name: formData.get("name"),
    product_id: formData.get("product_id"),
    status: formData.get("status"),
    summary: formData.get("summary"),
    github_account: formData.get("github_account"),
    repos: json(formData.get("repos")),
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
      github_account: z.string().trim().transform(emptyToNull).refine((v) => v === null || ACCOUNT_RE.test(v), "La cuenta de GitHub solo lleva letras, números y guiones."),
      repos: reposSchema,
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

// ---------------------------------------------------------------- GitHub
export type GithubReposResult = { ok: true; repos: GithubRepoItem[] } | { ok: false; message: string };
export type GithubSyncResult = { ok: true; data: GithubData; syncedAt: string } | { ok: false; message: string };

/** Repositorios de una cuenta de GitHub, para elegir los del proyecto. */
export async function listGithubRepos(account: string): Promise<GithubReposResult> {
  const { role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: NOT_ADMIN.message };
  const login = String(account).trim();
  if (!ACCOUNT_RE.test(login)) return { ok: false, message: "Escribe una cuenta de GitHub válida (solo letras, números y guiones)." };
  try { return { ok: true, repos: await listRepos(login) }; }
  catch (e) { return { ok: false, message: e instanceof GithubError ? e.message : "No se pudo consultar GitHub." }; }
}

/** Trae de GitHub los datos de la cuenta y de sus repositorios y los guarda en la ficha (junto con la cuenta y los repositorios elegidos). */
export async function syncProjectGithub(id: string, account: string, repos: { url: string; label: string }[]): Promise<GithubSyncResult> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: NOT_ADMIN.message };
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Proyecto no válido." };
  const login = String(account).trim();
  if (!ACCOUNT_RE.test(login)) return { ok: false, message: "Escribe una cuenta de GitHub válida." };
  const parsed = reposSchema.safeParse(repos);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const names: string[] = [];
  for (const r of parsed.data) {
    const p = parseRepoUrl(r.url)!;
    if (p.owner.toLowerCase() !== login.toLowerCase()) return { ok: false, message: `El repositorio «${p.repo}» no pertenece a la cuenta ${login}.` };
    names.push(p.repo);
  }

  try {
    const data = await syncGithub(login, names);
    const syncedAt = new Date().toISOString();
    // Las direcciones se guardan como las devuelve GitHub (mayúsculas y minúsculas correctas).
    const saved = parsed.data.map((r, i) => ({ url: data.repos[i].url, label: r.label }));
    const { error } = await supabase
      .from("projects")
      .update({ github_account: data.account.login, repos: saved, github_data: data, github_synced_at: syncedAt })
      .eq("id", id);
    if (error) return { ok: false, message: "Se consultó GitHub pero no se pudo guardar en la ficha." };
    revalidatePath("/admin/proyectos");
    return { ok: true, data, syncedAt };
  } catch (e) {
    return { ok: false, message: e instanceof GithubError ? e.message : "No se pudo consultar GitHub." };
  }
}
