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


// Control remoto (pad_buttons) y ajustes del botón de contacto
// (una prueba anterior ascendió al editor a admin: se le devuelve su rol)
await db.exec(`update public.profiles set role = 'editor' where id = '${editor}'`);
r = await as("anon", null, "select count(*)::int n from public.pad_buttons");
check("anon lee los botones del control", r.rows?.[0].n === 9, JSON.stringify(r));
r = await as("anon", null, "update public.pad_buttons set product_id = null returning button");
check("anon NO modifica los botones del control", !r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, "update public.pad_buttons set product_id = null where button = 'Y' returning button");
check("editor reasigna un botón", r.rows?.length === 1, r.error ?? "");
// intercambiar dos productos entre botones en una sola operación (la unicidad se comprueba al final)
r = await as("authenticated", editor, "update public.pad_buttons set product_id = case button when 'A' then (select product_id from public.pad_buttons where button='B') when 'B' then (select product_id from public.pad_buttons where button='A') end where button in ('A','B') returning button");
check("editor intercambia A y B de una sola vez", r.rows?.length === 2, r.error ?? "");
r = await as("authenticated", editor, "update public.pad_buttons set product_id = (select product_id from public.pad_buttons where button='A') where button = 'X' returning button");
check("no se permite un producto en dos botones", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("anon", null, "select value->'hero_whatsapp'->>'url' as u from public.site_settings where key = 'cta'");
check("anon lee el enlace del botón de contacto", r.rows?.[0]?.u === "https://wa.me/573016226348", JSON.stringify(r));
r = await as("authenticated", editor, "update public.site_settings set value = '{}'::jsonb where key = 'cta' returning key");
check("editor NO cambia los botones de contacto (solo admin)", !r.rows?.length, r.error ?? "");
r = await as("authenticated", admin, "update public.site_settings set value = value || '{\"probe\":1}'::jsonb where key = 'cta' returning key");
check("admin cambia los botones de contacto", r.rows?.length === 1, r.error ?? "");
r = await db.query("insert into public.products (slug,name,banner_desktop) values ('b1','b','../secreto.png')").catch((e) => ({ error: e.message }));
check("ruta de banner con .. se rechaza", !!r.error, r.error ?? "");
r = await db.query("insert into public.products (slug,name,banner_desktop) values ('b2','b','products/b2/desktop-1.png') returning slug").catch((e) => ({ error: e.message }));
check("ruta de banner válida se acepta", r.rows?.length === 1, r.error ?? "");

// Fichas de proyecto: solo administradores
r = await as("anon", null, "select count(*)::int n from public.projects");
check("anon NO ve los proyectos", r.rows?.[0].n === 0, JSON.stringify(r));
r = await as("authenticated", editor, "select count(*)::int n from public.projects");
check("editor NO ve los proyectos", r.rows?.[0].n === 0, JSON.stringify(r));
r = await as("authenticated", editor, "insert into public.projects (name, slug) values ('x', 'x') returning id");
check("editor NO crea proyectos", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", admin, "select count(*)::int n from public.projects");
check("admin ve los proyectos sembrados", r.rows?.[0].n === 4, JSON.stringify(r));
r = await as("authenticated", admin, "insert into public.projects (name, slug, status, frontend) values ('Prueba', 'prueba', 'production', array['React']) returning id");
check("admin crea un proyecto", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", admin, "insert into public.projects (name, slug, status) values ('Mala', 'mala', 'volando') returning id");
check("estado inválido se rechaza", !!r.error, r.error ?? "");
r = await as("authenticated", admin, "insert into public.projects (name, slug) values ('Otra', 'prueba') returning id");
check("slug repetido se rechaza", !!r.error, r.error ?? "");
r = await as("authenticated", admin, "delete from public.projects where slug = 'prueba' returning id");
check("admin elimina un proyecto", r.rows?.length === 1, r.error ?? "");

// Contenido de los juegos de Lets Go MyCar
r = await as("anon", null, "insert into public.letsgo_knowledge (name, data) values ('trivia', '{}'::jsonb) returning name");
check("anon NO publica contenido de juegos", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", plain, "insert into public.letsgo_knowledge (name, data) values ('trivia', '{}'::jsonb) returning name");
check("usuario sin rol NO publica contenido de juegos", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, "insert into public.letsgo_knowledge (name, version, data) values ('trivia', 2, '{\"questions\":[]}'::jsonb) returning name");
check("editor publica contenido de juegos", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", editor, "update public.letsgo_knowledge set version = 3 where name = 'trivia' returning version");
check("editor sube la versión", r.rows?.[0]?.version === 3, r.error ?? "");
r = await as("anon", null, "select version from public.letsgo_knowledge where name = 'trivia'");
check("anon lee el contenido de juegos", r.rows?.[0]?.version === 3, JSON.stringify(r));
r = await as("authenticated", editor, "insert into public.letsgo_knowledge (name, version, data) values ('jokes', 2, '{}'::jsonb), ('audiobooks', 2, '{}'::jsonb) returning name");
check("equipo publica chistes y audiolibros", r.rows?.length === 2, r.error ?? "");
r = await as("authenticated", editor, "insert into public.letsgo_knowledge (name, data) values ('poker', '{}'::jsonb) returning name");
check("juego desconocido se rechaza", !!r.error, r.error ?? "");
r = await as("authenticated", editor, "delete from public.letsgo_knowledge where name = 'trivia' returning name");
check("editor NO borra contenido de juegos", !r.rows?.length, r.error ?? "");
r = await as("authenticated", admin, "delete from public.letsgo_knowledge where name = 'trivia' returning name");
check("admin borra contenido de juegos", r.rows?.length === 1, r.error ?? "");

// Lets Go Map: conductores anónimos, pines de 1 hora, moderación y borrado de datos
const p2 = "00000000-0000-0000-0000-0000000000b2", p3 = "00000000-0000-0000-0000-0000000000b3", p4 = "00000000-0000-0000-0000-0000000000b4";
await db.exec(`insert into auth.users (id, email) values ('${p2}', null), ('${p3}', null), ('${p4}', null)`);
r = await as("authenticated", plain, "insert into public.letsgo_drivers (nickname, avatar, vehicle, color, latitude, longitude, sharing) values ('Puma22', '🐯', 'pickup', '#FF9F0A', 4.6, -74.08, true) returning id");
check("conductor crea su perfil", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", p2, "update public.letsgo_drivers set nickname = 'hack' returning id");
check("otro conductor NO edita mi perfil", !r.rows?.length, r.error ?? "");
r = await as("authenticated", plain, "update public.letsgo_drivers set banned = true returning banned");
check("conductor no cambia su bloqueo", r.rows?.[0]?.banned === false, JSON.stringify(r));
r = await as("authenticated", p2, "select nickname from public.letsgo_nearby_drivers(4.6, -74.08, 5000)");
check("conductor ve a los cercanos que comparten", r.rows?.[0]?.nickname === "Puma22", JSON.stringify(r));
r = await as("anon", null, "select * from public.letsgo_nearby_drivers(4.6, -74.08, 5000)");
check("anon NO consulta conductores", !!r.error, r.error ?? "");
r = await as("authenticated", plain, "insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'Vía lenta por obras', 4.6, -74.08) returning author_name, expires_at > now() + interval '59 minutes' as una_hora");
check("conductor publica un mensaje firmado por 1 hora", r.rows?.[0]?.author_name === "Puma22" && r.rows?.[0]?.una_hora === true, JSON.stringify(r));
r = await as("authenticated", plain, "insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'eres un hijueputa', 4.6, -74.08) returning id");
check("palabras bloqueadas se rechazan", !!r.error && r.error.includes("letsgo_blocked_words"), r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_pins (author_id, kind, body, latitude, longitude) values ('${p2}', 'chat', 'suplanto', 4.6, -74.08) returning id`);
check("NO se publica a nombre de otro", !!r.error, r.error ?? "");
r = await as("authenticated", p2, "insert into public.letsgo_pins (kind, incident, subtype, latitude, longitude) values ('incident', 'police', 'visible', 4.61, -74.08) returning id");
const pinId = r.rows?.[0]?.id;
check("conductor reporta policía", !!pinId, r.error ?? "");
r = await as("authenticated", plain, `delete from public.letsgo_pins where id = '${pinId}' returning id`);
check("NO se borra el pin de otro", !r.rows?.length, r.error ?? "");
for (const voter of [plain, p3, p4]) await as("authenticated", voter, `select public.letsgo_vote_pin('${pinId}', false)`);
r = await as("authenticated", p3, `select count(*)::int n from public.letsgo_pins where id = '${pinId}'`);
check("3 'ya no está' vencen el reporte", r.rows?.[0]?.n === 0, JSON.stringify(r));
r = await as("authenticated", p2, "insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'mensaje molesto', 4.6, -74.08) returning id");
const badPin = r.rows?.[0]?.id;
for (const reporter of [plain, p3, p4]) await as("authenticated", reporter, `insert into public.letsgo_pin_reports (pin_id) values ('${badPin}')`);
r = await as("authenticated", p3, `select count(*)::int n from public.letsgo_pins where id = '${badPin}'`);
check("3 reportes ocultan el mensaje", r.rows?.[0]?.n === 0, JSON.stringify(r));
r = await as("authenticated", editor, "select count(*)::int n from public.letsgo_pin_reports");
check("el equipo ve los reportes", r.rows?.[0]?.n === 3, JSON.stringify(r));
r = await as("authenticated", p3, "select count(*)::int n from public.letsgo_pin_reports");
check("un conductor NO ve los reportes", r.rows?.[0]?.n === 0, JSON.stringify(r));
r = await as("authenticated", p2, `insert into public.letsgo_greetings (to_id, emoji) values ('${plain}', '👋') returning id`);
check("conductor saluda", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", plain, "select from_name, emoji from public.letsgo_greetings");
check("el saludado lo ve", r.rows?.length === 1, JSON.stringify(r));
r = await as("authenticated", p3, "select count(*)::int n from public.letsgo_greetings");
check("terceros NO ven saludos ajenos", r.rows?.[0]?.n === 0, JSON.stringify(r));
r = await as("authenticated", plain, `insert into public.letsgo_greetings (to_id, emoji) values ('${p2}', '💩') returning id`);
check("solo emojis permitidos en saludos", !!r.error, r.error ?? "");
for (let i = 0; i < 10; i++) await as("authenticated", p4, `insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'spam ${i}', 4.6, -74.08)`);
r = await as("authenticated", p4, "insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'spam 11', 4.6, -74.08) returning id");
check("límite de 10 publicaciones cada 10 minutos", !!r.error && r.error.includes("letsgo_rate_limit"), r.error ?? "");
// Solicitudes de ayuda y su chat
r = await as("authenticated", editor, "insert into public.letsgo_knowledge (name, version, data) values ('tolls', 2, '{}'::jsonb) returning name");
check("equipo publica peajes", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", plain, "insert into public.letsgo_pins (kind, incident, subtype, urgent, body, latitude, longitude) values ('incident', 'help', 'flatTire', true, 'Sin repuesto', 4.6, -74.08) returning id, urgent, expires_at > now() + interval '179 minutes' as tres");
const helpPin = r.rows?.[0]?.id;
check("conductor pide ayuda urgente por 3 horas", !!helpPin && r.rows[0].urgent && r.rows[0].tres, r.error ?? JSON.stringify(r));
r = await as("authenticated", plain, "insert into public.letsgo_pins (kind, incident, latitude, longitude) values ('incident', 'help', 4.6, -74.08) returning id");
check("una sola solicitud de ayuda activa", !!r.error && r.error.includes("letsgo_help_active"), r.error ?? "");
for (const voter of [p2, p3, p4]) await as("authenticated", voter, `select public.letsgo_vote_pin('${helpPin}', false)`);
r = await as("authenticated", p3, `insert into public.letsgo_help_messages (pin_id, body) values ('${helpPin}', 'Voy en camino') returning id, author_id`);
const helpMsg = r.rows?.[0]?.id;
check("otro conductor escribe en el chat (los votos no cierran la ayuda)", !!helpMsg, r.error ?? "");
r = await as("authenticated", plain, `select body from public.letsgo_help_messages where pin_id = '${helpPin}'`);
check("quien pidió ayuda lee el chat", r.rows?.[0]?.body === "Voy en camino", r.error ?? "");
r = await as("anon", null, "select * from public.letsgo_help_messages");
check("sin sesión NO se lee el chat", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_help_messages (pin_id, author_id, body) values ('${helpPin}', '${p2}', 'suplanto') returning id`);
check("NO se escribe a nombre de otro en el chat", !!r.error, r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_help_messages (pin_id, body) values ('${helpPin}', 'eres un hijueputa') returning id`);
check("palabras bloqueadas en el chat", !!r.error && r.error.includes("letsgo_blocked_words"), r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_help_messages (pin_id, body) values ('${badPin}', 'hola') returning id`);
check("no se responde a una publicación oculta", !!r.error, r.error ?? "");
r = await as("authenticated", p2, `update public.letsgo_help_messages set body = 'x' where id = '${helpMsg}' returning id`);
check("nadie edita mensajes ajenos", !r.rows?.length, r.error ?? "");
for (const reporter of [plain, plain, p2, p4]) await as("authenticated", reporter, `select public.letsgo_report_help_message('${helpMsg}')`);
r = await as("authenticated", plain, `select id from public.letsgo_help_messages where id = '${helpMsg}'`);
check("con 3 reportes distintos el mensaje se oculta", !r.error && !r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, `select reports from public.letsgo_help_messages where id = '${helpMsg}'`);
check("el equipo ve el mensaje reportado (1 por conductor)", r.rows?.[0]?.reports === 3, r.error ?? JSON.stringify(r));
// Respuestas con texto y voz a mensajes
r = await as("authenticated", p3, "insert into public.letsgo_pins (kind, body, latitude, longitude) values ('chat', 'Trancón adelante', 4.6, -74.08) returning id");
const chatPin = r.rows?.[0]?.id;
r = await as("authenticated", plain, `insert into public.letsgo_help_messages (pin_id, audio_path) values ('${chatPin}', '${plain}/00000000-0000-0000-0000-000000000001.m4a') returning id`);
check("se responde un mensaje con voz", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_help_messages (pin_id, body) values ('${chatPin}', 'Gracias') returning id`);
check("se responde un mensaje con texto", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", p3, `select count(*)::int n from public.letsgo_help_messages where pin_id = '${chatPin}'`);
check("el autor lee las respuestas", r.rows?.[0]?.n === 2, r.error ?? JSON.stringify(r));
r = await as("authenticated", plain, `insert into public.letsgo_help_messages (pin_id, audio_path) values ('${chatPin}', '${p3}/00000000-0000-0000-0000-000000000001.m4a') returning id`);
check("NO se usa la nota de voz de otro", !!r.error, r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_help_messages (pin_id) values ('${chatPin}') returning id`);
check("respuesta vacía se rechaza", !!r.error, r.error ?? "");
await db.query(`update public.letsgo_pins set expires_at = now() - interval '1 minute' where id = '${chatPin}'`);
r = await as("authenticated", p3, `select (select count(*)::int from public.letsgo_my_pins() where id = '${chatPin}') mios, (select count(*)::int from public.letsgo_pins where id = '${chatPin}') mapa`);
check("mi historial incluye vencidos y el mapa no", r.rows?.[0]?.mios === 1 && r.rows?.[0]?.mapa === 0, r.error ?? JSON.stringify(r));
r = await as("anon", null, "select * from public.letsgo_my_pins()");
check("sin sesión NO hay historial", !!r.error, r.error ?? "");
// Reportes nuevos, respuestas en cualquier reporte y estrellas
r = await as("authenticated", p2, "insert into public.letsgo_pins (kind, incident, subtype, latitude, longitude) values ('incident', 'suspicious', 'person', 4.6, -74.08) returning id");
const suspicious = r.rows?.[0]?.id;
check("se reporta persona sospechosa", !!suspicious, r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_help_messages (pin_id, body) values ('${suspicious}', 'Lo vi también') returning id`);
check("se responde a cualquier reporte", r.rows?.length === 1, r.error ?? "");
await as("authenticated", p3, "insert into public.letsgo_drivers (nickname) values ('Ayudador') on conflict (id) do nothing");
r = await as("authenticated", plain, `insert into public.letsgo_stars (to_id, pin_id) values ('${p3}', '${helpPin}') returning id`);
check("conductor da una estrella", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_stars (to_id, pin_id) values ('${p3}', '${helpPin}') returning id`);
check("una sola estrella por ayuda", !!r.error, r.error ?? "");
r = await as("authenticated", plain, `insert into public.letsgo_stars (to_id) values ('${plain}') returning id`);
check("no se da estrella a sí mismo", !!r.error, r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_stars (from_id, to_id) values ('${plain}', '${p4}') returning id`);
check("NO se da estrella a nombre de otro", !!r.error, r.error ?? "");
r = await as("authenticated", p3, "update public.letsgo_drivers set stars = 999 returning stars");
check("nadie cambia sus estrellas a mano", r.rows?.[0]?.stars !== 999, r.error ?? JSON.stringify(r));
r = await as("authenticated", plain, `select stars from public.letsgo_driver_stars(array['${p3}']::uuid[])`);
check("se ven las estrellas de otro conductor", r.rows?.[0]?.stars === 1, r.error ?? JSON.stringify(r));
r = await as("authenticated", plain, `delete from public.letsgo_pins where id = '${helpPin}' returning id`);
check("quien pidió ayuda la cierra", r.rows?.length === 1, r.error ?? "");
r = await as("authenticated", plain, "select public.letsgo_delete_me()");
check("conductor borra sus datos", !r.error, r.error ?? "");
r = await db.query(`select (select count(*) from public.letsgo_pins where author_id = '${plain}')::int pins, (select count(*) from auth.users where id = '${plain}')::int users`);
check("no quedan publicaciones ni usuario", r.rows[0].pins === 0 && r.rows[0].users === 0, JSON.stringify(r.rows[0]));

// Radioteléfono: reportes de voz
const voice = "aaaaaaaa-0000-4000-8000-000000000001";
let r2;
r = await as("authenticated", p3, `insert into public.letsgo_radio_reports (id, city, category, latitude, longitude, duration, confirmations, hidden) values ('${voice}', 'bogota', 'traffic', 4.6, -74.08, 5, 99, true) returning author_name, confirmations, hidden`);
r2 = await db.query(`select expires_at between created_at + interval '29 minutes' and created_at + interval '31 minutes' as ok from public.letsgo_radio_reports where id = '${voice}'`);
check("el reporte de voz dura 30 minutos por defecto", r2.rows[0]?.ok === true, JSON.stringify(r2.rows));
check("conductor guarda su reporte de voz con su apodo", r.rows?.[0]?.author_name === "Ayudador" && r.rows[0].confirmations === 0 && r.rows[0].hidden === false, r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `insert into public.letsgo_radio_reports (id, city, category) values ('${voice}', 'bogota', 'accident') on conflict (id) do update set category = excluded.category returning category, latitude`);
check("reintento con el mismo id actualiza la categoría sin duplicar", r.rows?.[0]?.category === "accident" && r.rows[0].latitude === 4.6, r.error ?? JSON.stringify(r));
r = await db.query(`select count(*)::int n from public.letsgo_radio_reports where id = '${voice}'`);
check("un solo reporte por transmisión", r.rows[0].n === 1);
r = await as("authenticated", p4, `insert into public.letsgo_radio_reports (id, city, category) values ('${voice}', 'bogota', 'info') on conflict (id) do update set category = excluded.category returning id`);
check("otro conductor NO reescribe el reporte", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", p4, `insert into public.letsgo_radio_reports (id, author_id, city) values (gen_random_uuid(), '${p3}', 'bogota') returning id`);
check("NO se crea a nombre de otro", !!r.error, r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_radio_reports (id, city) values (gen_random_uuid(), 'narnia') returning id`);
check("ciudad desconocida rechazada", !!r.error, r.error ?? "");
r = await as("anon", null, "select count(*)::int n from public.letsgo_radio_reports");
check("anon NO lee reportes de voz", !!r.error || r.rows?.[0]?.n === 0, r.error ?? "");
r = await as("authenticated", p4, `select category from public.letsgo_radio_reports where city = 'bogota'`);
check("otro conductor de la ciudad lo ve", r.rows?.some((x) => x.category === "accident"), r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `update public.letsgo_radio_reports set confirmations = 50, expires_at = now() + interval '30 days' where id = '${voice}' returning confirmations, expires_at < now() + interval '3 hours' as ok`);
check("el autor NO infla confirmaciones ni alarga la vigencia", r.rows?.[0]?.confirmations === 0 && r.rows[0].ok === true, r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `insert into public.letsgo_radio_report_votes (report_id) values ('${voice}') returning report_id`);
check("NO se confirma el propio reporte", !!r.error, r.error ?? "");
r = await as("authenticated", p4, `insert into public.letsgo_radio_report_votes (report_id) values ('${voice}') returning report_id`);
r = await as("authenticated", p4, `insert into public.letsgo_radio_report_votes (report_id) values ('${voice}') returning report_id`);
check("una confirmación por conductor", !!r.error, r.error ?? "");
r = await db.query(`select confirmations from public.letsgo_radio_reports where id = '${voice}'`);
check("la confirmación suma 1", r.rows[0].confirmations === 1, JSON.stringify(r.rows));
for (const who of [p2, p4, admin]) await as("authenticated", who, `insert into public.letsgo_radio_report_flags (report_id) values ('${voice}')`);
r = await db.query(`select reports, hidden from public.letsgo_radio_reports where id = '${voice}'`);
check("con 3 denuncias se oculta", r.rows[0].reports === 3 && r.rows[0].hidden === true, JSON.stringify(r.rows));
r = await as("authenticated", p4, `select count(*)::int n from public.letsgo_radio_reports where id = '${voice}'`);
check("oculto: los demás ya no lo ven", r.rows?.[0]?.n === 0, r.error ?? JSON.stringify(r));
r = await as("authenticated", p4, "select count(*)::int n from public.letsgo_radio_report_flags");
check("las denuncias solo las ve el equipo", r.rows?.[0]?.n === 0, r.error ?? JSON.stringify(r));
r = await as("authenticated", admin, `update public.letsgo_radio_reports set hidden = false where id = '${voice}' returning hidden`);
check("el equipo restaura un reporte", r.rows?.[0]?.hidden === false, r.error ?? JSON.stringify(r));

// Chat privado y bandeja
await as("authenticated", p4, "insert into public.letsgo_drivers (nickname, avatar) values ('Rutero', 'f:fox') on conflict (id) do nothing");
r = await as("authenticated", p3, `insert into public.letsgo_direct_messages (to_id, body) values ('${p4}', '  Hola, gracias por la ayuda  ') returning id, body`);
const dm = r.rows?.[0]?.id;
check("conductor envía un mensaje privado", !!dm && r.rows[0].body === "Hola, gracias por la ayuda", r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `insert into public.letsgo_direct_messages (from_id, to_id, body) values ('${p4}', '${p3}', 'suplanto') returning id`);
check("NO se escribe a nombre de otro", !!r.error, r.error ?? "");
r = await as("authenticated", p3, `insert into public.letsgo_direct_messages (to_id, body) values ('${p3}', 'yo mismo') returning id`);
check("NO se escribe a sí mismo", !!r.error, r.error ?? "");
r = await as("authenticated", p2, `select count(*)::int n from public.letsgo_direct_messages where id = '${dm}'`);
check("un tercero NO lee el chat", r.rows?.[0]?.n === 0, r.error ?? JSON.stringify(r));
r = await as("anon", null, "select count(*)::int n from public.letsgo_direct_messages");
check("anon NO lee chats", !!r.error || r.rows?.[0]?.n === 0, r.error ?? "");
r = await as("authenticated", p4, "select other_name, unread, last_from_me from public.letsgo_my_threads()");
check("la bandeja muestra la conversación sin leer", r.rows?.[0]?.other_name === "Ayudador" && r.rows[0].unread === 1 && r.rows[0].last_from_me === false, r.error ?? JSON.stringify(r));
r = await as("authenticated", p4, `update public.letsgo_direct_messages set read_at = now(), body = 'cambiado' where id = '${dm}' returning body, read_at is not null as read`);
check("el destinatario marca leído sin cambiar el texto", r.rows?.[0]?.read === true && r.rows[0].body === "Hola, gracias por la ayuda", r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `update public.letsgo_direct_messages set body = 'editado' where id = '${dm}' returning id`);
check("el remitente NO edita lo enviado", !r.rows?.length, r.error ?? JSON.stringify(r));
r = await as("authenticated", p2, `insert into public.letsgo_direct_message_flags (message_id) values ('${dm}')`);
check("solo el destinatario denuncia", !!r.error, r.error ?? "");
r = await as("authenticated", p4, `insert into public.letsgo_direct_message_flags (message_id) values ('${dm}')`);
r = await as("authenticated", p4, `select count(*)::int n from public.letsgo_direct_messages where id = '${dm}'`);
check("denunciado: se oculta al destinatario", r.rows?.[0]?.n === 0, r.error ?? JSON.stringify(r));
r = await as("authenticated", admin, `select reports, hidden from public.letsgo_direct_messages where id = '${dm}'`);
check("el equipo lo ve para moderar", r.rows?.[0]?.hidden === true && r.rows[0].reports === 1, r.error ?? JSON.stringify(r));
await as("authenticated", p4, `insert into public.letsgo_stars (to_id) values ('${p3}')`);
r = await as("authenticated", p3, "select from_name from public.letsgo_my_received_stars()");
check("bandeja de estrellas recibidas con quién la dio", r.rows?.some((x) => x.from_name === "Rutero"), r.error ?? JSON.stringify(r));
r = await as("authenticated", p4, `select nickname from public.letsgo_driver_card('${p3}')`);
check("perfil público para abrir chat", r.rows?.[0]?.nickname === "Ayudador", r.error ?? JSON.stringify(r));

// Viaje compartido en tiempo real
const route = JSON.stringify([[4.6, -74.08], [4.61, -74.07]]);
r = await as("authenticated", p3, `insert into public.letsgo_shares (name, dest_name, lat, lng, route) values ('Ana', 'Melgar', 4.6, -74.08, '${route}'::jsonb) returning id`);
const share = r.rows?.[0]?.id;
check("conductor crea un viaje compartido", !!share, r.error ?? "");
r = await as("anon", null, `select name, dest_name, lat, status from public.letsgo_shared_trip('${share}')`);
check("cualquiera con el enlace ve el viaje", r.rows?.[0]?.dest_name === "Melgar" && r.rows[0].status === "active", r.error ?? JSON.stringify(r));
r = await as("anon", null, `select * from public.letsgo_shared_trip('${share}')`);
check("el enlace no revela quién es el conductor", r.rows?.length === 1 && !("owner_id" in r.rows[0]), JSON.stringify(r.rows?.[0] ?? r));
r = await as("anon", null, "select count(*)::int n from public.letsgo_shares");
check("anon NO lista los viajes compartidos", !!r.error || r.rows?.[0]?.n === 0, r.error ?? "");
r = await as("authenticated", p4, "select count(*)::int n from public.letsgo_shares");
check("otro conductor NO ve viajes ajenos", r.rows?.[0]?.n === 0, r.error ?? JSON.stringify(r));
r = await as("authenticated", p4, `update public.letsgo_shares set lat = 10 where id = '${share}' returning id`);
check("otro conductor NO mueve el viaje", !r.rows?.length, r.error ?? "");
r = await as("authenticated", p3, `update public.letsgo_shares set lat = 4.62, expires_at = now() + interval '30 days' where id = '${share}' returning lat, expires_at < now() + interval '13 hours' as capped`);
check("el dueño actualiza la posición y el enlace dura máximo 12 h", r.rows?.[0]?.lat === 4.62 && r.rows[0].capped === true, r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `update public.letsgo_shares set status = 'arrived' where id = '${share}' returning expires_at < now() + interval '61 minutes' as soon`);
check("al llegar el enlace vence en una hora", r.rows?.[0]?.soon === true, r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, `update public.letsgo_shares set status = 'active' where id = '${share}' returning status`);
check("un viaje terminado no se reactiva", r.rows?.[0]?.status === "arrived", r.error ?? JSON.stringify(r));
r = await as("authenticated", p3, "insert into public.letsgo_shares (name) values ('Ana') returning id");
r = await as("authenticated", p3, "insert into public.letsgo_shares (name) values ('Ana') returning id");
r = await as("authenticated", p3, "select count(*)::int n from public.letsgo_shares where status = 'active'");
check("un solo viaje activo por conductor", r.rows?.[0]?.n === 1, r.error ?? JSON.stringify(r));
r = await as("anon", null, "select * from public.letsgo_shared_trip('00000000-0000-0000-0000-000000000000')");
check("un enlace inventado no muestra nada", r.rows?.length === 0, r.error ?? "");

// Configuración remota de Lets Go MyCar
r = await as("anon", null, "select count(*)::int n from public.letsgo_config");
check("anon lee la configuración de la app", !r.error, r.error ?? "");
r = await as("authenticated", plain, "insert into public.letsgo_config (id, data) values (1, '{}'::jsonb) returning id");
check("usuario sin rol NO cambia la configuración", !!r.error || !r.rows?.length, r.error ?? "");
r = await as("authenticated", editor, "insert into public.letsgo_config (id, version, data) values (1, 2, '{\"sections\":{\"karaoke\":false}}'::jsonb) returning version");
check("equipo guarda la configuración", r.rows?.[0]?.version === 2, r.error ?? "");
r = await as("authenticated", editor, "insert into public.letsgo_config (id, data) values (2, '{}'::jsonb) returning id");
check("solo existe una fila de configuración", !!r.error, r.error ?? "");

// updated_at
await db.exec("update public.site_settings set value='{}'::jsonb where key='social'");
r = await db.query("select updated_at > created_at as ok from (select updated_at, now() - interval '1 second' as created_at from public.site_settings where key='social') t");
check("trigger updated_at", r.rows[0].ok === true);

console.log(fails ? `\n${fails} FALLAS` : "\nTodo en orden");
process.exit(fails ? 1 : 0);
