-- Lets Go MyCar · Radioteléfono (Fase 5): reportes de voz guardados por ciudad.
-- - Un reporte por transmisión: el id lo genera el iPhone (reintentos o reconexiones no duplican).
-- - Vencen a las 2 horas. El audio NO se guarda; solo categoría, lugar (si hay) y duración.
-- - Confirmaciones de otros conductores y denuncias: con 3 denuncias se oculta hasta revisarlo en el panel.

create table public.letsgo_radio_reports (
  id uuid primary key,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  author_avatar text not null default '',
  city text not null check (city in ('bogota','medellin','cali','barranquilla','cartagena','bucaramanga','pereira','manizales','santamarta','villavicencio')),
  category text not null default 'info' check (category in ('traffic','accident','hazard','blocked','closure','info')),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  duration real not null default 0 check (duration between 0 and 300),
  transcript text check (char_length(transcript) <= 500),
  confirmations integer not null default 0,
  reports integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours',
  check ((latitude is null) = (longitude is null))
);
create index letsgo_radio_reports_city on public.letsgo_radio_reports (city, created_at desc);
create index letsgo_radio_reports_author on public.letsgo_radio_reports (author_id, created_at desc);

alter table public.letsgo_radio_reports enable row level security;
create policy "conductores leen reportes de voz vigentes" on public.letsgo_radio_reports
  for select to authenticated using ((expires_at > now() and not hidden) or author_id = (select auth.uid()) or (select public.is_staff()));
create policy "conductor crea su reporte de voz" on public.letsgo_radio_reports
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "conductor corrige su reporte de voz" on public.letsgo_radio_reports
  for update to authenticated using (author_id = (select auth.uid()) or (select public.is_staff()))
  with check (author_id = (select auth.uid()) or (select public.is_staff()));
create policy "conductor o equipo borra reporte de voz" on public.letsgo_radio_reports
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_staff()));
revoke all on public.letsgo_radio_reports from anon;

-- Reglas que no dependen de la app: apodo y avatar desde el perfil, suspendidos fuera, límite de envíos,
-- y el autor solo puede corregir la categoría y la transcripción.
create or replace function public.letsgo_before_radio_report() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_driver public.letsgo_drivers%rowtype;
begin
  if tg_op = 'INSERT' then
    select * into v_driver from public.letsgo_drivers where id = new.author_id;
    if v_driver.banned then raise exception 'letsgo_banned'; end if;
    if (select count(*) from public.letsgo_radio_reports where author_id = new.author_id and created_at > now() - interval '1 hour') >= 40 then
      raise exception 'letsgo_rate_limit';
    end if;
    new.author_name := coalesce(v_driver.nickname, 'Conductor');
    new.author_avatar := coalesce(v_driver.avatar, '');
    new.created_at := now();
    new.expires_at := now() + interval '2 hours';
    new.confirmations := 0;
    new.reports := 0;
    new.hidden := false;
  elsif not public.is_staff() then
    new.id := old.id;
    new.author_id := old.author_id;
    new.author_name := old.author_name;
    new.author_avatar := old.author_avatar;
    new.city := old.city;
    new.latitude := old.latitude;
    new.longitude := old.longitude;
    new.duration := old.duration;
    new.created_at := old.created_at;
    new.expires_at := old.expires_at;
    -- Contadores y ocultamiento solo los cambian los votos, las denuncias o el equipo.
    if coalesce(current_setting('letsgo.radio', true), 'off') <> 'on' then
      new.confirmations := old.confirmations;
      new.reports := old.reports;
      new.hidden := old.hidden;
    end if;
  end if;
  return new;
end $$;
create trigger letsgo_before_radio_report before insert or update on public.letsgo_radio_reports
  for each row execute function public.letsgo_before_radio_report();

-- ---------------------------------------------------------------- confirmaciones ("sigue ahí")
create table public.letsgo_radio_report_votes (
  report_id uuid not null references public.letsgo_radio_reports (id) on delete cascade,
  voter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, voter_id)
);
alter table public.letsgo_radio_report_votes enable row level security;
create policy "conductor ve sus confirmaciones" on public.letsgo_radio_report_votes
  for select to authenticated using (voter_id = (select auth.uid()) or (select public.is_staff()));
create policy "conductor confirma" on public.letsgo_radio_report_votes
  for insert to authenticated with check (voter_id = (select auth.uid()));

create or replace function public.letsgo_after_radio_vote() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select author_id from public.letsgo_radio_reports where id = new.report_id) = new.voter_id then
    raise exception 'letsgo_own_report';
  end if;
  perform set_config('letsgo.radio', 'on', true);
  update public.letsgo_radio_reports set confirmations = confirmations + 1 where id = new.report_id;
  perform set_config('letsgo.radio', 'off', true);
  return null;
end $$;
create trigger letsgo_after_radio_vote after insert on public.letsgo_radio_report_votes
  for each row execute function public.letsgo_after_radio_vote();

-- ---------------------------------------------------------------- denuncias (moderación)
create table public.letsgo_radio_report_flags (
  report_id uuid not null references public.letsgo_radio_reports (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null default 'inapropiado' check (char_length(reason) <= 200),
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (report_id, reporter_id)
);
alter table public.letsgo_radio_report_flags enable row level security;
create policy "conductor denuncia" on public.letsgo_radio_report_flags
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "equipo revisa denuncias de voz" on public.letsgo_radio_report_flags
  for select to authenticated using ((select public.is_staff()));
create policy "equipo marca denuncias revisadas" on public.letsgo_radio_report_flags
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

create or replace function public.letsgo_after_radio_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('letsgo.radio', 'on', true);
  update public.letsgo_radio_reports
    set reports = reports + 1, hidden = hidden or reports + 1 >= 3
    where id = new.report_id;
  perform set_config('letsgo.radio', 'off', true);
  return null;
end $$;
create trigger letsgo_after_radio_flag after insert on public.letsgo_radio_report_flags
  for each row execute function public.letsgo_after_radio_flag();

-- Limpieza: los vencidos hace más de un día se borran al crear reportes nuevos.
create or replace function public.letsgo_cleanup_radio_reports() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.letsgo_radio_reports where expires_at < now() - interval '1 day' and reports = 0;
  return null;
end $$;
create trigger letsgo_cleanup_radio_reports after insert on public.letsgo_radio_reports
  for each statement execute function public.letsgo_cleanup_radio_reports();
