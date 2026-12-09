# Base de datos (Supabase)

Migraciones en `migrations/`, en orden:

| Archivo | Contenido |
| --- | --- |
| `0001_schema.sql` | Tablas, tipos, funciones `is_staff()` / `is_admin()` y trigger de `updated_at`. |
| `0002_rls.sql` | Reglas de seguridad a nivel de fila. |
| `0003_storage.sql` | Bucket público `media` y sus reglas. |
| `0004_seed_content.sql` | Categorías, 6 servicios, 5 productos, el juego, ajustes y SEO del home. |
| `0017_letsgo_knowledge.sql` | Contenido de los juegos de voz de la app iOS Lets Go MyCar (lectura pública, escribe el equipo). |
| `0018_letsgo_map.sql` | Lets Go Map: conductores anónimos, reportes, mensajes y notas de voz de 1 hora, saludos y moderación. Requiere activar los inicios de sesión anónimos. |
| `0019_letsgo_config.sql` | Configuración remota de Lets Go MyCar: secciones, apps activas e iconos (lectura pública, escribe el equipo). |
| `0020_letsgo_new_games.sql` | Permite guardar el contenido de los juegos Chistes y Audiolibros. |
| `0021_letsgo_help_tolls.sql` | Lets Go Map: solicitudes de ayuda con chat y moderación, y peajes editables. |
| `0022_letsgo_replies.sql` | Lets Go Map: responder con texto o voz a mensajes y notas de voz, e historial de mis reportes. |
| `0023_letsgo_stars_reports.sql` | Lets Go Map: persona sospechosa y semáforos, respuestas en todos los reportes y estrellas de reconocimiento. |
| `0024_letsgo_live_share.sql` | Lets Go Maps: compartir viaje o ubicación en tiempo real con un enlace (12 h máximo). |
| `0025_letsgo_radio_reports.sql` | Radioteléfono: reportes de voz por ciudad (vencen en 2 h, sin audio), confirmaciones y denuncias con moderación. |
| `0026_letsgo_radio_minutes.sql` | Radioteléfono: los reportes de voz duran 30 min por defecto, ajustable en Configuración (5–240 min). |
| `0027_letsgo_direct_messages.sql` | Chat privado entre conductores, denuncias, bandeja (conversaciones y estrellas recibidas) y perfil público. |

## Quién puede qué

| | Visitante (anon) | Usuario sin rol | Editor | Admin |
| --- | --- | --- | --- | --- |
| Contenido publicado | leer | leer | leer | leer |
| Borradores | no | no | leer y escribir | leer y escribir |
| Leads (mensajes del formulario) | no | no | leer y editar | leer, editar y borrar |
| Ajustes del sitio | leer | leer | leer | leer y escribir |
| Perfiles y roles | no | solo el propio | leer | gestionar |

Los leads los inserta el servidor con la `service role` (el formulario de contacto, fase 6). Esa clave **nunca** va al navegador.

## Aplicarlas

Opción A, con la CLI de Supabase:

```bash
npx supabase login
npx supabase link --project-ref <ref-del-proyecto>
npx supabase db push
```

Opción B, a mano: abre *SQL Editor* en el panel de Supabase y pega cada archivo, en orden.

## Primer administrador

1. En *Authentication > Providers > Email* **desactiva "Allow new users to sign up"**. Los usuarios del equipo se crean desde el panel.
2. En *Authentication > Users* crea tu usuario con correo y contraseña.
3. En el *SQL Editor* dale el rol de admin:

```sql
insert into public.profiles (id, email, role)
select id, email, 'admin' from auth.users where email = 'tu-correo@ejemplo.com';
```

Sin fila en `profiles`, el usuario no tiene ningún permiso de escritura.

## Pruebas

```bash
npm run db:test
```

Levanta un Postgres en memoria, aplica las migraciones y comprueba las reglas de seguridad (qué ve y qué no puede hacer cada tipo de usuario). Corre también en CI.

## Tipos de TypeScript

Con el proyecto creado: `SUPABASE_PROJECT_ID=<ref> npm run db:types` genera `src/lib/supabase/database.types.ts`.
