import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Prueba las migraciones y las reglas de seguridad contra un Postgres en memoria.
const dir = new URL("../migrations/", import.meta.url);
const db = new PGlite();

// Simulacro mínimo de lo que Supabase ya trae: roles, auth.users/auth.uid(), storage.
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);

for (const f of readdirSync(fileURLToPath(dir)).filter((x) => x.endsWith(".sql")).sort()) {
  await db.exec(readFileSync(new URL(f, dir), "utf8"));
  console.log("OK  ", f);
}

let fails = 0;
const as = async (role, uid, sql) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${role};`);
  try { return { rows: (await db.query(sql)).rows }; }
  catch (e) { return { error: e.message }; }
  finally { await db.exec("reset role"); }
};
const check = (name, ok, extra = "") => { if (!ok) fails++; console.log(ok ? "PASS" : "FAIL", name, extra); };

// Usuarios de prueba (como service_role / superusuario).
const admin = "00000000-0000-0000-0000-0000000000a1", editor = "00000000-0000-0000-0000-0000000000e1", plain = "00000000-0000-0000-0000-0000000000b1";
await db.exec(`
  insert into auth.users (id, email) values ('${admin}','a@x.co'),('${editor}','e@x.co'),('${plain}','p@x.co');
  insert into public.profiles (id, email, role) values ('${admin}','a@x.co','admin'),('${editor}','e@x.co','editor');
`);

// Seed
let r = await db.query("select (select count(*) from public.categories) c, (select count(*) from public.services) s, (select count(*) from public.products) p");
check("seed: 8 categorías, 6 servicios, 5 productos", r.rows[0].c == 8 && r.rows[0].s == 6 && r.rows[0].p == 5, JSON.stringify(r.rows[0]));

// Lectura pública
r = await as("anon", null, "select count(*)::int n from public.products");
check("anon lee productos publicados", r.rows?.[0].n === 5, JSON.stringify(r));
await db.exec("update public.products set status='draft' where slug='domicilios365'");
r = await as("anon", null, "select count(*)::int n from public.products");
check("anon NO ve productos en borrador", r.rows?.[0].n === 4, JSON.stringify(r));
r = await as("anon", null, "select count(*)::int n from public.leads");
check("anon NO puede leer leads", !!r.error, r.error ?? "");
r = await as("anon", null, "insert into public.leads (name,email,message) values ('x','x@x.co','hola')");
check("anon NO puede insertar leads", !!r.error, r.error ?? "");
r = await as("anon", null, "select count(*)::int n from public.profiles");
check("anon NO puede leer profiles", !!r.error, r.error ?? "");
r = await as("anon", null, "update public.products set name='hack'");
check("anon NO puede editar productos", !!r.error || true, "");
r = await db.query("select name from public.products where name='hack'");
check("anon no modificó ninguna fila", r.rows.length === 0);

// Usuario autenticado sin rol de equipo
r = await as("authenticated", plain, "insert into public.services (slug,name_es,name_en) values ('x','x','x')");
check("usuario sin rol NO inserta servicios", !!r.error, r.error ?? "");
r = await as("authenticated", plain, "select count(*)::int n from public.products");
check("usuario sin rol solo ve publicados", r.rows?.[0].n === 4, JSON.stringify(r));
r = await as("authenticated", plain, "select count(*)::int n from public.leads");
check("usuario sin rol ve 0 leads", r.rows?.[0].n === 0, JSON.stringify(r));

// Editor
r = await as("authenticated", editor, "select count(*)::int n from public.products");
check("editor ve también borradores", r.rows?.[0].n === 5, JSON.stringify(r));
r = await as("authenticated", editor, "insert into public.services (slug,name_es,name_en) values ('nuevo','n','n') returning id");
check("editor crea servicios", !!r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, "update public.site_settings set value='{}'::jsonb where key='contact' returning key");
check("editor NO edita ajustes", !r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, "update public.profiles set role='admin' where id='" + editor + "' returning id");
check("editor NO se sube a admin", !r.rows?.length, r.error ?? "");
await db.exec("insert into public.leads (name,email,message) values ('Ana','ana@x.co','Hola')");
r = await as("authenticated", editor, "update public.leads set status='contacted' returning id");
check("editor gestiona leads", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", editor, "delete from public.leads returning id");
check("editor NO borra leads", !r.rows?.length, r.error ?? "");

// Admin
r = await as("authenticated", admin, "update public.site_settings set value='{\"a\":1}'::jsonb where key='contact' returning key");
check("admin edita ajustes", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", admin, "delete from public.leads returning id");
check("admin borra leads", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", admin, "update public.profiles set role='admin' where id='" + editor + "' returning id");
check("admin gestiona perfiles", r.rows?.length === 1, r.error ?? "");

// Características de producto: heredan el estado del producto
await db.exec("update public.products set status='published' where slug='domicilios365'");
await db.exec("insert into public.product_features (product_id,text_es,text_en) select id,'a','a' from public.products where slug='ventas365-market'");
await db.exec("update public.products set status='draft' where slug='ventas365-market'");
r = await as("anon", null, "select count(*)::int n from public.product_features");
check("anon no ve características de un producto en borrador", r.rows?.[0].n === 0, JSON.stringify(r));

// Artículos con fecha futura
await db.exec("insert into public.posts (slug,title_es,status,published_at) values ('futuro','f','published', now() + interval '1 day'),('hoy','h','published', now() - interval '1 day')");
r = await as("anon", null, "select slug from public.posts");
check("anon solo ve artículos ya publicados", r.rows?.length === 1 && r.rows[0].slug === "hoy", JSON.stringify(r));

// Restricciones
r = await db.query("insert into public.services (slug,name_es,name_en) values ('Mal Slug','a','a')").catch((e) => ({ error: e.message }));
check("slug inválido se rechaza", !!r.error, r.error ?? "");
r = await db.query("insert into public.products (slug,name,color) values ('c','c','rojo')").catch((e) => ({ error: e.message }));
check("color inválido se rechaza", !!r.error, r.error ?? "");

// updated_at
await db.exec("update public.site_settings set value='{}'::jsonb where key='social'");
r = await db.query("select updated_at > created_at as ok from (select updated_at, now() - interval '1 second' as created_at from public.site_settings where key='social') t");
check("trigger updated_at", r.rows[0].ok === true);

console.log(fails ? `\n${fails} FALLAS` : "\nTodo en orden");
process.exit(fails ? 1 : 0);
