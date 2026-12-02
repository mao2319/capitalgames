-- Configuración de la app iOS Lets Go MyCar que se administra en /admin/letsgo/configuracion:
-- secciones visibles, apps activas e iconos (apps, navegación, radio, karaoke y juegos).
-- La app la lee en /api/letsgo/config.json sin publicar otra versión. Una sola fila (id = 1).

create table public.letsgo_config (
  id smallint primary key default 1 check (id = 1),
  version integer not null default 1 check (version > 0),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger set_updated_at before update on public.letsgo_config
  for each row execute function public.set_updated_at();

alter table public.letsgo_config enable row level security;
create policy "publico lee la configuracion de la app" on public.letsgo_config
  for select to anon, authenticated using (true);
create policy "equipo crea la configuracion de la app" on public.letsgo_config
  for insert to authenticated with check ((select public.is_staff()));
create policy "equipo edita la configuracion de la app" on public.letsgo_config
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
