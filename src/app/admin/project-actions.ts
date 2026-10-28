"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROJECT_STATUS, ROW_LISTS, STACK_KEYS, type RowListKey } from "@/content/stack";
import { requireStaff } from "@/lib/admin";
import { ACCOUNT_RE, GithubError, listRepos, parseRepoUrl, syncGithub, type GithubData, type GithubRepoItem } from "@/lib/github";
import { groupRepos, type GroupRepo } from "@/lib/github-group";
import { scanStack, type ScanResult } from "@/lib/github-stack";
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
export type GithubSyncResult =
  | { ok: true; data: GithubData; syncedAt: string; stack: ScanResult["stack"] | null; evidence: ScanResult["evidence"] }
  | { ok: false; message: string };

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

    // Al sincronizar también se deducen las tecnologías; las nuevas se crean y se marcan en la ficha (mejor esfuerzo).
    let scanned: ScanResult | null = null;
    try {
      scanned = await scanStack(login, names.map((name) => ({ name })));
      const { data: cur } = await supabase.from("projects").select("frontend,backend,databases,email_services,deploy_platforms").eq("id", id).single();
      if (cur) {
        const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
        await supabase.from("projects").update({
          frontend: union(cur.frontend, scanned.stack.frontend), backend: union(cur.backend, scanned.stack.backend),
          databases: union(cur.databases, scanned.stack.databases), email_services: union(cur.email_services, scanned.stack.email_services),
          deploy_platforms: union(cur.deploy_platforms, scanned.stack.deploy_platforms),
        }).eq("id", id);
      }
    } catch { /* sin permiso de contenido o sin cupo: la sincronización de datos igual quedó guardada */ }

    revalidatePath("/admin/proyectos");
    return { ok: true, data, syncedAt, stack: scanned?.stack ?? null, evidence: scanned?.evidence ?? [] };
  } catch (e) {
    return { ok: false, message: e instanceof GithubError ? e.message : "No se pudo consultar GitHub." };
  }
}

export type StackScanResult =
  | { ok: true; stack: ScanResult["stack"]; evidence: ScanResult["evidence"]; scanned: string[]; truncated: boolean }
  | { ok: false; message: string };

/** Deduce las tecnologías del proyecto leyendo los archivos de configuración de sus repositorios en GitHub. */
export async function scanProjectStack(account: string, repos: { url: string; label: string }[]): Promise<StackScanResult> {
  const { role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: NOT_ADMIN.message };
  const login = String(account).trim();
  if (!ACCOUNT_RE.test(login)) return { ok: false, message: "Escribe una cuenta de GitHub válida." };
  const parsed = reposSchema.safeParse(repos);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (parsed.data.length === 0) return { ok: false, message: "Primero elige al menos un repositorio del proyecto." };

  const names: { name: string }[] = [];
  for (const r of parsed.data) {
    const p = parseRepoUrl(r.url)!;
    if (p.owner.toLowerCase() !== login.toLowerCase()) return { ok: false, message: `El repositorio «${p.repo}» no pertenece a la cuenta ${login}.` };
    names.push({ name: p.repo });
  }
  try {
    const res = await scanStack(login, names);
    return { ok: true, ...res };
  } catch (e) {
    return { ok: false, message: e instanceof GithubError ? e.message : "No se pudo escanear el repositorio." };
  }
}

// ---------------------------------------------------------------- importar proyectos desde GitHub
export type ImportRepo = GroupRepo & { linkedTo: string | null };
export type ImportGroup = {
  name: string;
  slug: string;
  repos: ImportRepo[];
  /** new: se crea; merge: ya hay un proyecto con ese nombre y se le añaden los repositorios que falten; exists: todo está ya registrado. */
  status: "new" | "merge" | "exists";
  existingName: string | null;
  /** El repositorio de perfil de la cuenta (mismo nombre que el usuario) no suele ser un proyecto. */
  profile: boolean;
};
export type ImportPreview = { ok: true; groups: ImportGroup[] } | { ok: false; message: string };
export type ImportResult =
  | { ok: true; created: number; merged: number; skipped: number; scanned: number; note: string | null }
  | { ok: false; message: string };

type ProjectLite = { id: string; name: string; slug: string; repos: { url: string; label: string }[]; frontend: string[]; backend: string[]; databases: string[]; email_services: string[]; deploy_platforms: string[]; github_account: string | null };

async function loadProjects(supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"]) {
  const { data } = await supabase.from("projects").select("id,name,slug,repos,frontend,backend,databases,email_services,deploy_platforms,github_account");
  return (data ?? []) as ProjectLite[];
}
/**
 * Proyecto ya registrado al que corresponde un nombre: mismo nombre, mismo sin guiones (patria-milagro = patriamilagro)
 * o que termine igual (cotizador-seguros365 para seguros365). Así no se duplican proyectos con otro formato de nombre.
 */
function findTarget(projects: ProjectLite[], slug: string) {
  const flat = (v: string) => v.replace(/-/g, "");
  const key = flat(slug);
  return (
    projects.find((p) => p.slug === slug) ??
    projects.find((p) => flat(p.slug) === key) ??
    (key.length >= 6 ? projects.find((p) => flat(p.slug).endsWith(key)) : undefined)
  );
}
const linkedMap = (projects: ProjectLite[]) => {
  const m = new Map<string, string>();
  for (const p of projects) for (const r of p.repos) m.set(r.url.toLowerCase(), p.name);
  return m;
};

/** Agrupa los repositorios de la cuenta en proyectos y marca cuáles ya existen en el panel (para no duplicarlos). */
export async function previewGithubImport(account: string): Promise<ImportPreview> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: NOT_ADMIN.message };
  const login = String(account).trim();
  if (!ACCOUNT_RE.test(login)) return { ok: false, message: "Escribe una cuenta de GitHub válida (solo letras, números y guiones)." };

  try {
    const [repos, projects] = await Promise.all([listRepos(login), loadProjects(supabase)]);
    const linked = linkedMap(projects);
    const groups: ImportGroup[] = groupRepos(repos.filter((r) => !r.archived)).map((g) => {
      const items: ImportRepo[] = g.repos.map((r) => ({ ...r, linkedTo: linked.get(r.url.toLowerCase()) ?? null }));
      const target = findTarget(projects, g.slug);
      const missing = items.filter((r) => !r.linkedTo);
      return {
        name: g.name, slug: g.slug, repos: items,
        status: missing.length === 0 ? "exists" : target ? "merge" : "new",
        existingName: target?.name ?? (missing.length === 0 ? items[0].linkedTo : null),
        profile: g.repos.length === 1 && g.repos[0].name.toLowerCase() === login.toLowerCase(),
      };
    });
    return { ok: true, groups };
  } catch (e) {
    return { ok: false, message: e instanceof GithubError ? e.message : "No se pudo consultar GitHub." };
  }
}

const importSchema = z
  .array(z.object({ name: z.string().trim().min(1).max(80), repos: reposSchema }))
  .min(1, "Marca al menos un proyecto para importar.")
  .max(40, "Máximo 40 proyectos por importación.");

/**
 * Crea un proyecto por cada grupo marcado y, si ya existe uno con ese nombre, le añade los repositorios que no tenga.
 * Un repositorio que ya está en cualquier proyecto nunca se vuelve a registrar. Con `scan`, además deduce las tecnologías.
 */
export async function importGithubProjects(account: string, groups: { name: string; repos: { url: string; label: string }[] }[], scan: boolean): Promise<ImportResult> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") return { ok: false, message: NOT_ADMIN.message };
  const login = String(account).trim();
  if (!ACCOUNT_RE.test(login)) return { ok: false, message: "Escribe una cuenta de GitHub válida." };
  const parsed = importSchema.safeParse(groups);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  let projects = await loadProjects(supabase);
  const linked = linkedMap(projects);
  let created = 0, merged = 0, skipped = 0, scanned = 0;
  let note: string | null = null;

  for (const g of parsed.data) {
    const slug = slugify(g.name);
    if (!slug) { skipped++; continue; }
    const fresh = g.repos.filter((r) => {
      const p = parseRepoUrl(r.url);
      return p && p.owner.toLowerCase() === login.toLowerCase() && !linked.has(r.url.toLowerCase());
    });
    if (fresh.length === 0) { skipped++; continue; }

    const existing = findTarget(projects, slug);
    let target: ProjectLite;
    if (existing) {
      const repos = [...existing.repos, ...fresh];
      const { error } = await supabase.from("projects").update({ repos, github_account: existing.github_account ?? login }).eq("id", existing.id);
      if (error) { skipped++; continue; }
      target = { ...existing, repos };
      merged++;
    } else {
      const { data, error } = await supabase
        .from("projects")
        .insert({ name: g.name, slug, status: "development", github_account: login, repos: fresh })
        .select("id,name,slug,repos,frontend,backend,databases,email_services,deploy_platforms,github_account")
        .single();
      if (error || !data) { skipped++; continue; }
      target = data as ProjectLite;
      created++;
    }
    for (const r of fresh) linked.set(r.url.toLowerCase(), target.name);

    if (scan) {
      try {
        const res = await scanStack(login, fresh.map((r) => ({ name: parseRepoUrl(r.url)!.repo })));
        const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
        const { error } = await supabase.from("projects").update({
          frontend: union(target.frontend, res.stack.frontend), backend: union(target.backend, res.stack.backend),
          databases: union(target.databases, res.stack.databases), email_services: union(target.email_services, res.stack.email_services),
          deploy_platforms: union(target.deploy_platforms, res.stack.deploy_platforms),
        }).eq("id", target.id);
        if (!error) scanned++;
      } catch (e) {
        note ??= e instanceof GithubError ? e.message : "No se pudieron escanear las tecnologías.";
      }
    }
    projects = await loadProjects(supabase);
  }

  revalidatePath("/admin/proyectos");
  return { ok: true, created, merged, skipped, scanned, note };
}
