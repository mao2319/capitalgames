-- Contenido de los juegos de voz de la app iOS "Lets Go MyCar".
-- La app descarga /api/letsgo/knowledge/manifest.json y cada archivo cuya versión sea mayor a la que tiene.
-- Sin fila para un juego, la API sirve el contenido por defecto incluido en el repositorio (src/content/letsgo).

create table public.letsgo_knowledge (
  name text primary key check (name in ('trivia', 'millionaire', 'hangman', 'genie', 'animals', 'films', 'ispy')),
  version integer not null default 1 check (version > 0),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger set_updated_at before update on public.letsgo_knowledge
  for each row execute function public.set_updated_at();

alter table public.letsgo_knowledge enable row level security;

-- Es contenido público de los juegos: cualquiera lo lee. Solo el equipo lo escribe.
create policy "publico lee contenido de juegos" on public.letsgo_knowledge
  for select to anon, authenticated using (true);
create policy "equipo crea contenido de juegos" on public.letsgo_knowledge
  for insert to authenticated with check ((select public.is_staff()));
create policy "equipo edita contenido de juegos" on public.letsgo_knowledge
  for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin borra contenido de juegos" on public.letsgo_knowledge
  for delete to authenticated using ((select public.is_admin()));
