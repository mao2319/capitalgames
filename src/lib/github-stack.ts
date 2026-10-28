import "server-only";
import { STACK_KEYS, type StackKey } from "@/content/stack";
import { GithubError, gh } from "./github";

export type DetectedStack = Record<StackKey, string[]>;
export type Evidence = { tech: string; key: StackKey; repo: string; file: string };
export type ScanResult = { stack: DetectedStack; evidence: Evidence[]; scanned: string[]; truncated: boolean };

type Rule = { key: StackKey; tech: string };
type Hit = Rule & { file: string };

const MAX_FILES = 10;       // archivos de configuración que se leen por repositorio
const MAX_BYTES = 200_000;  // un archivo más grande se ignora

/** Dependencias de package.json -> tecnología. Se busca por nombre exacto o por prefijo (terminado en /). */
const NPM: [string, Rule][] = [
  ["react", { key: "frontend", tech: "React" }], ["next", { key: "frontend", tech: "Next.js" }],
  ["vue", { key: "frontend", tech: "Vue" }], ["nuxt", { key: "frontend", tech: "Nuxt" }],
  ["@angular/core", { key: "frontend", tech: "Angular" }], ["svelte", { key: "frontend", tech: "Svelte" }],
  ["astro", { key: "frontend", tech: "Astro" }], ["jquery", { key: "frontend", tech: "jQuery" }],
  ["react-native", { key: "frontend", tech: "React Native" }], ["tailwindcss", { key: "frontend", tech: "Tailwind CSS" }],
  ["typescript", { key: "frontend", tech: "TypeScript" }],
  ["express", { key: "backend", tech: "Express" }], ["@nestjs/core", { key: "backend", tech: "NestJS" }],
  ["fastify", { key: "backend", tech: "Node.js" }], ["koa", { key: "backend", tech: "Node.js" }], ["hono", { key: "backend", tech: "Node.js" }],
  ["@supabase/supabase-js", { key: "databases", tech: "Supabase" }], ["@supabase/ssr", { key: "databases", tech: "Supabase" }],
  ["mongoose", { key: "databases", tech: "MongoDB" }], ["mongodb", { key: "databases", tech: "MongoDB" }],
  ["pg", { key: "databases", tech: "PostgreSQL" }], ["postgres", { key: "databases", tech: "PostgreSQL" }],
  ["mysql", { key: "databases", tech: "MySQL" }], ["mysql2", { key: "databases", tech: "MySQL" }],
  ["mssql", { key: "databases", tech: "SQL Server" }], ["sqlite3", { key: "databases", tech: "SQLite" }], ["better-sqlite3", { key: "databases", tech: "SQLite" }],
  ["firebase", { key: "databases", tech: "Firebase" }], ["firebase-admin", { key: "databases", tech: "Firebase" }],
  ["redis", { key: "databases", tech: "Redis" }], ["ioredis", { key: "databases", tech: "Redis" }],
  ["@neondatabase/serverless", { key: "databases", tech: "Neon" }], ["@planetscale/database", { key: "databases", tech: "PlanetScale" }],
  ["resend", { key: "email_services", tech: "Resend" }], ["@sendgrid/mail", { key: "email_services", tech: "SendGrid" }],
  ["nodemailer", { key: "email_services", tech: "SMTP propio" }], ["mailgun.js", { key: "email_services", tech: "Mailgun" }],
  ["postmark", { key: "email_services", tech: "Postmark" }], ["@aws-sdk/client-ses", { key: "email_services", tech: "Amazon SES" }],
  ["@vercel/analytics", { key: "deploy_platforms", tech: "Vercel" }], ["@vercel/postgres", { key: "deploy_platforms", tech: "Vercel" }],
];

/** Texto dentro de requirements.txt, pyproject.toml, go.mod, .csproj, pom.xml, build.gradle, composer.json… -> tecnología. */
const TEXT: { file: RegExp; rules: [RegExp, Rule][] }[] = [
  { file: /(^|\/)(requirements[^/]*\.txt|pyproject\.toml|Pipfile)$/i, rules: [
    [/^\s*"?django\b/im, { key: "backend", tech: "Django" }], [/^\s*"?fastapi\b/im, { key: "backend", tech: "FastAPI" }],
    [/^\s*"?flask\b/im, { key: "backend", tech: "Python" }],
    [/psycopg|asyncpg/i, { key: "databases", tech: "PostgreSQL" }], [/pymongo|motor\b/i, { key: "databases", tech: "MongoDB" }],
    [/mysqlclient|pymysql/i, { key: "databases", tech: "MySQL" }], [/supabase/i, { key: "databases", tech: "Supabase" }],
    [/sendgrid/i, { key: "email_services", tech: "SendGrid" }], [/resend/i, { key: "email_services", tech: "Resend" }],
  ] },
  { file: /(^|\/)go\.mod$/i, rules: [
    [/./, { key: "backend", tech: "Go" }],
    [/jackc\/pgx|lib\/pq/i, { key: "databases", tech: "PostgreSQL" }], [/mongo-driver/i, { key: "databases", tech: "MongoDB" }],
    [/go-sql-driver\/mysql/i, { key: "databases", tech: "MySQL" }], [/supabase/i, { key: "databases", tech: "Supabase" }],
  ] },
  { file: /\.csproj$/i, rules: [
    [/Microsoft\.NET\.Sdk\.Web|AspNetCore/i, { key: "backend", tech: "C# / .NET" }],
    [/SqlServer|System\.Data\.SqlClient/i, { key: "databases", tech: "SQL Server" }], [/Npgsql/i, { key: "databases", tech: "PostgreSQL" }],
    [/MongoDB\.Driver/i, { key: "databases", tech: "MongoDB" }], [/Pomelo|MySql/i, { key: "databases", tech: "MySQL" }],
    [/SendGrid/i, { key: "email_services", tech: "SendGrid" }], [/Resend/i, { key: "email_services", tech: "Resend" }],
  ] },
  { file: /(^|\/)(pom\.xml|build\.gradle(\.kts)?)$/i, rules: [
    [/spring-boot/i, { key: "backend", tech: "Java / Spring" }],
    [/com\.android\.(application|library)/i, { key: "frontend", tech: "Android (Kotlin/Java)" }],
    [/org\.jetbrains\.kotlin|kotlin\(/i, { key: "frontend", tech: "Kotlin" }], [/compose/i, { key: "frontend", tech: "Jetpack Compose" }],
    [/androidx\.room|room-runtime/i, { key: "databases", tech: "Room" }],
    [/postgresql/i, { key: "databases", tech: "PostgreSQL" }], [/mysql/i, { key: "databases", tech: "MySQL" }],
    [/firebase/i, { key: "databases", tech: "Firebase" }], [/mongodb/i, { key: "databases", tech: "MongoDB" }],
  ] },
  { file: /(^|\/)composer\.json$/i, rules: [[/laravel\/framework/i, { key: "backend", tech: "PHP / Laravel" }]] },
  { file: /(^|\/)Gemfile$/i, rules: [[/\brails\b/i, { key: "backend", tech: "Ruby on Rails" }]] },
  { file: /(^|\/)pubspec\.yaml$/i, rules: [[/flutter/i, { key: "frontend", tech: "Flutter" }]] },
];

/** Archivos (por nombre) cuya sola presencia indica una tecnología. */
const PRESENCE: [RegExp, Rule][] = [
  [/(^|\/)vercel\.json$/i, { key: "deploy_platforms", tech: "Vercel" }],
  [/(^|\/)netlify\.toml$/i, { key: "deploy_platforms", tech: "Netlify" }],
  [/(^|\/)wrangler\.(toml|jsonc?)$/i, { key: "deploy_platforms", tech: "Cloudflare" }],
  [/(^|\/)fly\.toml$/i, { key: "deploy_platforms", tech: "Fly.io" }],
  [/(^|\/)railway\.(json|toml)$/i, { key: "deploy_platforms", tech: "Railway" }],
  [/(^|\/)render\.yaml$/i, { key: "deploy_platforms", tech: "Render" }],
  [/(^|\/)Dockerfile$/i, { key: "deploy_platforms", tech: "Docker" }],
  [/(^|\/)supabase\/(config\.toml|migrations\/)/i, { key: "databases", tech: "Supabase" }],
  [/(^|\/)AndroidManifest\.xml$/i, { key: "frontend", tech: "Android (Kotlin/Java)" }],
  [/(^|\/)(Package\.swift|Podfile)$|\.xcodeproj\//i, { key: "frontend", tech: "iOS (Swift)" }],
  [/(^|\/)ProjectSettings\/ProjectVersion\.txt$/i, { key: "frontend", tech: "Unity" }],
  [/(^|\/)project\.godot$/i, { key: "frontend", tech: "Godot" }],
  [/(^|\/)(app|pages|src\/app|src\/pages)\/api\/|(^|\/)route\.(ts|js)$/i, { key: "backend", tech: "Next.js (servidor)" }],
  [/\.sln$/i, { key: "backend", tech: "C# / .NET" }],
  [/(^|\/)(main|app)\.py$|(^|\/)manage\.py$/i, { key: "backend", tech: "Python" }],
];

/** Lenguajes de GitHub (desde este porcentaje) -> tecnología. Lo que no esté en las opciones se crea y se marca al detectarse. */
const MIN_LANGUAGE = 10;
const LANGUAGE: Record<string, Rule> = {
  Swift: { key: "frontend", tech: "Swift" }, Kotlin: { key: "frontend", tech: "Kotlin" }, "Objective-C": { key: "frontend", tech: "Objective-C" },
  Dart: { key: "frontend", tech: "Dart" }, JavaScript: { key: "frontend", tech: "JavaScript" }, TypeScript: { key: "frontend", tech: "TypeScript" },
  Python: { key: "backend", tech: "Python" }, Go: { key: "backend", tech: "Go" }, "C#": { key: "backend", tech: "C# / .NET" },
  PHP: { key: "backend", tech: "PHP" }, Ruby: { key: "backend", tech: "Ruby" }, Rust: { key: "backend", tech: "Rust" },
};

/** Palabras en la descripción y los temas (topics) del repositorio -> tecnología. */
const KEYWORDS: [RegExp, Rule][] = [
  [/swiftui/i, { key: "frontend", tech: "SwiftUI" }], [/uikit/i, { key: "frontend", tech: "UIKit" }],
  [/jetpack\s*compose|compose multiplatform/i, { key: "frontend", tech: "Jetpack Compose" }],
  [/\bkotlin\b/i, { key: "frontend", tech: "Kotlin" }], [/\bswift\b/i, { key: "frontend", tech: "Swift" }],
  [/flutter/i, { key: "frontend", tech: "Flutter" }], [/react[ -]native/i, { key: "frontend", tech: "React Native" }],
  [/swiftdata/i, { key: "databases", tech: "SwiftData" }], [/core\s*data/i, { key: "databases", tech: "Core Data" }],
  [/cloudkit/i, { key: "databases", tech: "CloudKit" }], [/supabase/i, { key: "databases", tech: "Supabase" }],
  [/firebase/i, { key: "databases", tech: "Firebase" }], [/\bsqlite\b/i, { key: "databases", tech: "SQLite" }],
];

/** Archivos de código de entrada (apps de iOS y Android) cuyas importaciones delatan la tecnología. */
const SOURCE_FILE = /(^|\/)[^/]*(App|ContentView|MainActivity)\.(swift|kt)$/;
const SOURCE: { file: RegExp; rules: [RegExp, Rule][] }[] = [
  { file: /\.swift$/, rules: [
    [/import SwiftUI/, { key: "frontend", tech: "SwiftUI" }], [/import UIKit/, { key: "frontend", tech: "UIKit" }],
    [/import SwiftData/, { key: "databases", tech: "SwiftData" }], [/import CoreData/, { key: "databases", tech: "Core Data" }],
    [/import CloudKit/, { key: "databases", tech: "CloudKit" }], [/import Supabase/, { key: "databases", tech: "Supabase" }],
    [/import Firebase/, { key: "databases", tech: "Firebase" }],
  ] },
  { file: /\.kt$/, rules: [
    [/androidx\.compose/, { key: "frontend", tech: "Jetpack Compose" }], [/androidx\.room/, { key: "databases", tech: "Room" }],
    [/supabase/i, { key: "databases", tech: "Supabase" }], [/com\.google\.firebase/, { key: "databases", tech: "Firebase" }],
  ] },
];

type Tree = { tree: { path: string; type: string; size?: number }[]; truncated: boolean };

/** Archivos de configuración que vale la pena leer: package.json y compañía, a poca profundidad (la raíz y uno o dos niveles). */
function manifests(paths: string[]) {
  const isManifest = (p: string) => /(^|\/)package\.json$/.test(p) || TEXT.some((t) => t.file.test(p));
  return paths.filter((p) => p.split("/").length <= 3 && !/(^|\/)(node_modules|vendor|\.git|dist|build|test|tests|examples?)\//i.test(p) && isManifest(p))
    .sort((a, b) => a.split("/").length - b.split("/").length).slice(0, MAX_FILES);
}

type RepoInfo = { default_branch: string; description: string | null; topics?: string[] };

async function scanRepo(owner: string, repo: string, info: RepoInfo): Promise<{ hits: Hit[]; truncated: boolean }> {
  const branch = info.default_branch;
  const t = await gh<Tree>(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  const files = t.tree.filter((n) => n.type === "blob");
  const paths = files.map((n) => n.path);
  const hits: Hit[] = [];

  for (const path of paths) for (const [re, rule] of PRESENCE) if (re.test(path)) hits.push({ ...rule, file: path });
  if (paths.some((p) => /\.xcodeproj\//i.test(p))) hits.push({ key: "frontend", tech: "iOS (Swift)", file: ".xcodeproj" });
  // Una página HTML sin package.json es un sitio estático.
  if (paths.includes("index.html") && !paths.some((p) => /(^|\/)package\.json$/.test(p))) hits.push({ key: "frontend", tech: "HTML / CSS / JS", file: "index.html" });

  const sizeOf = new Map(files.map((n) => [n.path, n.size ?? 0]));
  const reads = manifests(paths).filter((p) => (sizeOf.get(p) ?? 0) <= MAX_BYTES);
  const texts = await Promise.all(reads.map(async (p) => {
    try { return { p, text: await gh<string>(`/repos/${owner}/${repo}/contents/${p.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`, true) }; }
    catch (e) { if (e instanceof GithubError && /limit/i.test(e.message)) throw e; return null; }
  }));

  for (const f of texts) {
    if (!f) continue;
    if (/(^|\/)package\.json$/.test(f.p)) {
      try {
        const j = JSON.parse(f.text) as { dependencies?: object; devDependencies?: object };
        const deps = new Set([...Object.keys(j.dependencies ?? {}), ...Object.keys(j.devDependencies ?? {})]);
        for (const [dep, rule] of NPM) if (deps.has(dep)) hits.push({ ...rule, file: `${f.p} (${dep})` });
        // Node.js: cualquier servidor o paquete de Node que no sea solo un sitio de interfaz.
        if ([...deps].some((d) => ["express", "@nestjs/core", "fastify", "koa", "hono"].includes(d))) hits.push({ key: "backend", tech: "Node.js", file: f.p });
      } catch { /* package.json ilegible: se ignora */ }
      continue;
    }
    for (const t of TEXT) if (t.file.test(f.p)) for (const [re, rule] of t.rules) if (re.test(f.text)) hits.push({ ...rule, file: f.p });
  }

  // Archivos de entrada de apps móviles (App.swift, ContentView.swift, MainActivity.kt…).
  const sources = paths.filter((p) => p.split("/").length <= 6 && SOURCE_FILE.test(p) && (sizeOf.get(p) ?? 0) <= MAX_BYTES).slice(0, 3);
  const code = await Promise.all(sources.map(async (p) => {
    try { return { p, text: await gh<string>(`/repos/${owner}/${repo}/contents/${p.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`, true) }; }
    catch { return null; }
  }));
  for (const f of code) {
    if (!f) continue;
    for (const g of SOURCE) if (g.file.test(f.p)) for (const [re, rule] of g.rules) if (re.test(f.text)) hits.push({ ...rule, file: f.p });
  }

  // Descripción y temas del repositorio.
  const about = `${info.description ?? ""} ${(info.topics ?? []).join(" ")}`;
  for (const [re, rule] of KEYWORDS) if (re.test(about)) hits.push({ ...rule, file: "descripción del repositorio" });

  // Lenguajes que informa GitHub (por ejemplo Swift 89 % · Python 11 %).
  const languages = await gh<Record<string, number>>(`/repos/${owner}/${repo}/languages`).catch(() => ({}) as Record<string, number>);
  const total = Object.values(languages).reduce((a, b) => a + b, 0) || 1;
  const isAndroid = hits.some((h) => h.tech === "Android (Kotlin/Java)");
  for (const [lang, bytes] of Object.entries(languages)) {
    const percent = Math.round((bytes / total) * 100);
    if (percent < MIN_LANGUAGE) continue;
    const rule = lang === "Java" ? ({ key: isAndroid ? "frontend" : "backend", tech: "Java" } as Rule) : LANGUAGE[lang];
    if (rule) hits.push({ ...rule, file: `lenguaje ${lang} ${percent}%` });
  }
  // Swift, SwiftUI o UIKit significan una app de iOS aunque el proyecto de Xcode no se vea (por ejemplo, si se genera con XcodeGen).
  if (!hits.some((h) => h.tech === "iOS (Swift)") && hits.some((h) => ["Swift", "SwiftUI", "UIKit"].includes(h.tech))) {
    hits.push({ key: "frontend", tech: "iOS (Swift)", file: "código Swift" });
  }
  // Kotlin con Compose o con plugin de Android, igual para Android.
  if (!hits.some((h) => h.tech === "Android (Kotlin/Java)") && hits.some((h) => h.tech === "Jetpack Compose")) {
    hits.push({ key: "frontend", tech: "Android (Kotlin/Java)", file: "Jetpack Compose" });
  }
  return { hits, truncated: t.truncated };
}

/** Recorre los repositorios del proyecto y deduce sus tecnologías a partir de los archivos de configuración. */
export async function scanStack(owner: string, repos: { name: string }[]): Promise<ScanResult> {
  const stack = Object.fromEntries(STACK_KEYS.map((k) => [k, [] as string[]])) as DetectedStack;
  const evidence: Evidence[] = [];
  let truncated = false;
  const results = await Promise.all(repos.map(async (r) => {
    const info = await gh<RepoInfo>(`/repos/${owner}/${r.name}`);
    return { r, x: await scanRepo(owner, r.name, info) };
  }));
  for (const { r, x } of results) {
    truncated ||= x.truncated;
    for (const h of x.hits) {
      if (!stack[h.key].includes(h.tech)) stack[h.key].push(h.tech);
      if (!evidence.some((e) => e.tech === h.tech && e.repo === r.name)) evidence.push({ tech: h.tech, key: h.key, repo: r.name, file: h.file });
    }
  }
  return { stack, evidence, scanned: repos.map((r) => r.name), truncated };
}
