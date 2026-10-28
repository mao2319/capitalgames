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

type Tree = { tree: { path: string; type: string; size?: number }[]; truncated: boolean };

/** Archivos de configuración que vale la pena leer: package.json y compañía, a poca profundidad (la raíz y uno o dos niveles). */
function manifests(paths: string[]) {
  const isManifest = (p: string) => /(^|\/)package\.json$/.test(p) || TEXT.some((t) => t.file.test(p));
  return paths.filter((p) => p.split("/").length <= 3 && !/(^|\/)(node_modules|vendor|\.git|dist|build|test|tests|examples?)\//i.test(p) && isManifest(p))
    .sort((a, b) => a.split("/").length - b.split("/").length).slice(0, MAX_FILES);
}

async function scanRepo(owner: string, repo: string, branch: string): Promise<{ hits: Hit[]; truncated: boolean }> {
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
  return { hits, truncated: t.truncated };
}

/** Recorre los repositorios del proyecto y deduce sus tecnologías a partir de los archivos de configuración. */
export async function scanStack(owner: string, repos: { name: string }[]): Promise<ScanResult> {
  const stack = Object.fromEntries(STACK_KEYS.map((k) => [k, [] as string[]])) as DetectedStack;
  const evidence: Evidence[] = [];
  let truncated = false;
  const results = await Promise.all(repos.map(async (r) => {
    const info = await gh<{ default_branch: string }>(`/repos/${owner}/${r.name}`);
    return { r, x: await scanRepo(owner, r.name, info.default_branch) };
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
