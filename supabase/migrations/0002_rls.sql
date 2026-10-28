-- Seguridad a nivel de fila. Regla general:
--   anon / authenticated sin rol de equipo: solo leen contenido publicado.
--   equipo (admin o editor): leen y escriben todo el contenido.
--   admin: además gestiona perfiles, ajustes y borra leads.
--   leads: solo se insertan desde el servidor con la service role (que ignora RLS).

alter table public.profiles enable row level security;
alter table public.media enable row level security;
alter table public.categories enable row level security;
alter table public.services enable row level security;
alter table public.products enable row level security;
alter table public.product_features enable row level security;
alter table public.games enable row level security;
alter table public.entity_media enable row level security;
alter table public.posts enable row level security;
alter table public.clients enable row level security;
alter table public.testimonials enable row level security;
alter table public.leads enable row level security;
alter table public.page_seo enable row level security;
alter table public.site_settings enable row level security;

-- ---------------------------------------------------------------- perfiles
create policy "profiles: ver el propio o ser equipo" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));
create policy "profiles: admin crea" on public.profiles
  for insert to authenticated with check ((select public.is_admin()));
create policy "profiles: admin edita" on public.profiles
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "profiles: admin borra" on public.profiles
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- contenido con estado
do $$
declare t text;
begin
  foreach t in array array['categories', 'services', 'products', 'games', 'clients', 'testimonials'] loop
    execute format(
      'create policy "publico lee publicado" on public.%I
         for select to anon, authenticated using (status = ''published'')', t);
    execute format(
      'create policy "equipo lee todo" on public.%I
         for select to authenticated using ((select public.is_staff()))', t);
    execute format(
      'create policy "equipo crea" on public.%I
         for insert to authenticated with check ((select public.is_staff()))', t);
    execute format(
      'create policy "equipo edita" on public.%I
         for update to authenticated
         using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    execute format(
      'create policy "equipo borra" on public.%I
         for delete to authenticated using ((select public.is_staff()))', t);
  end loop;
end $$;

-- Artículos: además de publicados, su fecha de publicación no puede ser futura.
create policy "publico lee articulos publicados" on public.posts
  for select to anon, authenticated
  using (status = 'published' and (published_at is null or published_at <= now()));
create policy "equipo lee articulos" on public.posts
  for select to authenticated using ((select public.is_staff()));
create policy "equipo crea articulos" on public.posts
  for insert to authenticated with check ((select public.is_staff()));
create policy "equipo edita articulos" on public.posts
  for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "equipo borra articulos" on public.posts
  for delete to authenticated using ((select public.is_staff()));

-- ---------------------------------------------------------------- características de producto
create policy "publico lee caracteristicas de productos publicados" on public.product_features
  for select to anon, authenticated
  using (exists (
    select 1 from public.products p where p.id = product_id and p.status = 'published'
  ));
create policy "equipo lee caracteristicas" on public.product_features
  for select to authenticated using ((select public.is_staff()));
create policy "equipo crea caracteristicas" on public.product_features
  for insert to authenticated with check ((select public.is_staff()));
create policy "equipo edita caracteristicas" on public.product_features
  for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "equipo borra caracteristicas" on public.product_features
  for delete to authenticated using ((select public.is_staff()));

-- ---------------------------------------------------------------- medios, galerías y SEO (lectura pública)
do $$
declare t text;
begin
  foreach t in array array['media', 'entity_media', 'page_seo'] loop
    execute format(
      'create policy "publico lee" on public.%I for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "equipo crea" on public.%I
         for insert to authenticated with check ((select public.is_staff()))', t);
    execute format(
      'create policy "equipo edita" on public.%I
         for update to authenticated
         using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    execute format(
      'create policy "equipo borra" on public.%I
         for delete to authenticated using ((select public.is_staff()))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- ajustes del sitio
-- Solo guardan datos públicos (contacto, redes). Nunca claves ni secretos.
create policy "publico lee ajustes" on public.site_settings
  for select to anon, authenticated using (true);
create policy "admin crea ajustes" on public.site_settings
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin edita ajustes" on public.site_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra ajustes" on public.site_settings
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- leads
-- Sin política de inserción para anon: el formulario escribe desde el servidor con la service role.
create policy "equipo lee leads" on public.leads
  for select to authenticated using ((select public.is_staff()));
create policy "equipo edita leads" on public.leads
  for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin borra leads" on public.leads
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- privilegios de tabla
-- RLS filtra filas; los privilegios filtran tablas. anon nunca toca leads ni profiles.
revoke all on public.leads, public.profiles from anon;
