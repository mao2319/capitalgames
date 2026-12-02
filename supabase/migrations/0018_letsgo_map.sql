-- Lets Go Map (app iOS Lets Go MyCar): comunidad en la vía.
-- Conductores anónimos (Supabase Auth con "Allow anonymous sign-ins"), sin cuentas.
-- Mismo patrón que el chat de domicilios de ventas365: la base solo avisa "recarga" por Realtime
-- (broadcast) en el canal de la zona o del conductor; los datos se leen por REST con RLS.
--   letsgo:cell:<fila>:<columna>  celdas de 0,2° (~22 km)      evento 'pin'
--   letsgo:user:<uuid>            saludos para ese conductor   evento 'greeting'

-- ---------------------------------------------------------------- conductores
create table public.letsgo_drivers (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  avatar text not null default '🙂' check (char_length(avatar) <= 16),
  vehicle text not null default 'car' check (vehicle in (
    'car','sportsCar','taxi','suv','jeep','pickup','van','bus','truck','semiTruck','tractor',
    'police','ambulance','fireTruck','motorcycle','scooter','bicycle','airplane','helicopter','rocket','spaceship','ufo')),
  color text not null default '#F23D5C' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  heading real,
  speed real,
  sharing boolean not null default false,
  banned boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.letsgo_drivers enable row level security;
create policy "conductor ve su fila" on public.letsgo_drivers
  for select to authenticated using (id = (select auth.uid()) or (select public.is_staff()));
create policy "conductor crea su fila" on public.letsgo_drivers
  for insert to authenticated with check (id = (select auth.uid()) and banned = false);
create policy "conductor edita su fila" on public.letsgo_drivers
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and banned = false);
create policy "equipo modera conductores" on public.letsgo_drivers
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- El conductor no puede quitarse el bloqueo a sí mismo.
create function public.letsgo_keep_ban() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_staff() then
    new.banned := coalesce(old.banned, false);
  end if;
  return new;
end $$;
create trigger letsgo_keep_ban before update on public.letsgo_drivers
  for each row execute function public.letsgo_keep_ban();

-- Conductores visibles cerca (solo quienes comparten, activos en los últimos 3 minutos).
create function public.letsgo_nearby_drivers(p_lat double precision, p_lng double precision, p_radius_m double precision default 15000)
returns table (id uuid, nickname text, avatar text, vehicle text, color text,
               latitude double precision, longitude double precision, heading real, speed real)
language sql stable security definer set search_path = public as $$
  select d.id, d.nickname, d.avatar, d.vehicle, d.color, d.latitude, d.longitude, d.heading, d.speed
  from public.letsgo_drivers d
  where d.sharing and not d.banned
    and d.updated_at > now() - interval '3 minutes'
    and d.latitude between p_lat - p_radius_m / 111000.0 and p_lat + p_radius_m / 111000.0
    and d.longitude between p_lng - p_radius_m / (111000.0 * greatest(cos(radians(p_lat)), 0.1))
                        and p_lng + p_radius_m / (111000.0 * greatest(cos(radians(p_lat)), 0.1))
    and d.id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  limit 200
$$;
revoke execute on function public.letsgo_nearby_drivers(double precision, double precision, double precision) from public, anon;
grant execute on function public.letsgo_nearby_drivers(double precision, double precision, double precision) to authenticated;

-- ---------------------------------------------------------------- pines (reportes, mensajes, notas de voz)
create table public.letsgo_pins (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default 'Conductor',
  author_avatar text not null default '🙂',
  kind text not null check (kind in ('incident', 'chat', 'audio')),
  incident text check (incident in ('traffic','police','accident','hazard','weather','camera','closure','roadside')),
  subtype text check (char_length(subtype) <= 40),
  body text check (char_length(body) <= 280),
  audio_path text check (audio_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.m4a$'),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 hour',
  confirmations integer not null default 0,
  dismissals integer not null default 0,
  hidden boolean not null default false,
  check ((kind = 'incident' and incident is not null) or (kind = 'chat' and body is not null) or (kind = 'audio' and audio_path is not null))
);
create index letsgo_pins_area on public.letsgo_pins (latitude, longitude) where not hidden;
create index letsgo_pins_expiry on public.letsgo_pins (expires_at);

alter table public.letsgo_pins enable row level security;
create policy "conductores ven pines vigentes" on public.letsgo_pins
  for select to authenticated using ((expires_at > now() and not hidden) or (select public.is_staff()));
create policy "conductor publica" on public.letsgo_pins
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "autor o equipo borra" on public.letsgo_pins
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_staff()));
create policy "equipo modera pines" on public.letsgo_pins
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- Palabras bloqueadas (moderación básica; el equipo amplía la lista desde el panel).
create table public.letsgo_blocked_words (word text primary key);
alter table public.letsgo_blocked_words enable row level security;
create policy "equipo gestiona palabras" on public.letsgo_blocked_words
  for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
insert into public.letsgo_blocked_words (word) values
  ('hijueputa'), ('gonorrea'), ('malparido'), ('puta'), ('marica'), ('pendejo'), ('culo'), ('mierda'),
  ('fuck'), ('shit'), ('bitch'), ('asshole'), ('nigger'), ('faggot');

-- Antes de publicar: autor (apodo y avatar), límite de 10 por 10 minutos, palabras bloqueadas y 1 hora máxima.
create function public.letsgo_before_pin() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_driver public.letsgo_drivers;
  v_text text;
begin
  select * into v_driver from public.letsgo_drivers where id = new.author_id;
  if v_driver.banned then
    raise exception 'letsgo_banned';
  end if;
  new.author_name := coalesce(v_driver.nickname, 'Conductor');
  new.author_avatar := coalesce(v_driver.avatar, '🙂');
  new.created_at := now();
  new.expires_at := now() + interval '1 hour';
  new.confirmations := 0;
  new.dismissals := 0;
  new.hidden := false;
  if (select count(*) from public.letsgo_pins where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'letsgo_rate_limit';
  end if;
  v_text := lower(translate(coalesce(new.body, ''), 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
  if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
    raise exception 'letsgo_blocked_words';
  end if;
  return new;
end $$;
create trigger letsgo_before_pin before insert on public.letsgo_pins
  for each row execute function public.letsgo_before_pin();

-- Aviso por Realtime a la zona del pin (sin datos: la app recarga).
create function public.letsgo_ping(p_topic text, p_event text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform realtime.send('{}'::jsonb, p_event, p_topic, false);
exception when others then
  null;
end $$;

create function public.letsgo_after_pin() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_row public.letsgo_pins := coalesce(new, old);
begin
  perform public.letsgo_ping('letsgo:cell:' || floor(v_row.latitude * 5)::int || ':' || floor(v_row.longitude * 5)::int, 'pin');
  return null;
end $$;
create trigger letsgo_after_pin after insert or update or delete on public.letsgo_pins
  for each row execute function public.letsgo_after_pin();

-- "Sigue ahí" alarga 15 minutos (máx. 2 horas desde que se creó); 3 "ya no está" lo vencen.
create table public.letsgo_pin_votes (
  pin_id uuid not null references public.letsgo_pins (id) on delete cascade,
  voter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  still_there boolean not null,
  created_at timestamptz not null default now(),
  primary key (pin_id, voter_id)
);
alter table public.letsgo_pin_votes enable row level security;
create policy "conductor ve sus votos" on public.letsgo_pin_votes
  for select to authenticated using (voter_id = (select auth.uid()));

create function public.letsgo_vote_pin(p_pin uuid, p_still_there boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.letsgo_pin_votes (pin_id, voter_id, still_there) values (p_pin, auth.uid(), p_still_there)
  on conflict (pin_id, voter_id) do nothing;
  if not found then return; end if;
  if p_still_there then
    update public.letsgo_pins
      set confirmations = confirmations + 1,
          expires_at = least(expires_at + interval '15 minutes', created_at + interval '2 hours')
      where id = p_pin and kind = 'incident';
  else
    update public.letsgo_pins
      set dismissals = dismissals + 1,
          expires_at = case when dismissals + 1 >= 3 then now() else expires_at end
      where id = p_pin and kind = 'incident';
  end if;
end $$;
revoke execute on function public.letsgo_vote_pin(uuid, boolean) from public, anon;
grant execute on function public.letsgo_vote_pin(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------- reportes de contenido (moderación)
create table public.letsgo_pin_reports (
  pin_id uuid not null references public.letsgo_pins (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null default 'inappropriate' check (char_length(reason) <= 60),
  created_at timestamptz not null default now(),
  reviewed boolean not null default false,
  primary key (pin_id, reporter_id)
);
alter table public.letsgo_pin_reports enable row level security;
create policy "conductor reporta" on public.letsgo_pin_reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "equipo revisa reportes" on public.letsgo_pin_reports
  for select to authenticated using ((select public.is_staff()));
create policy "equipo marca revisado" on public.letsgo_pin_reports
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- Con 3 reportes el pin se oculta hasta que el equipo lo revise.
create function public.letsgo_after_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.letsgo_pin_reports where pin_id = new.pin_id) >= 3 then
    update public.letsgo_pins set hidden = true where id = new.pin_id;
  end if;
  return null;
end $$;
create trigger letsgo_after_report after insert on public.letsgo_pin_reports
  for each row execute function public.letsgo_after_report();

-- ---------------------------------------------------------------- saludos
create table public.letsgo_greetings (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  from_name text not null default 'Conductor',
  from_avatar text not null default '🙂',
  emoji text not null check (emoji in ('👋', '👍', '🚗', '😄', '❤️', '🙏')),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create index letsgo_greetings_to on public.letsgo_greetings (to_id, created_at);
alter table public.letsgo_greetings enable row level security;
create policy "conductor ve sus saludos" on public.letsgo_greetings
  for select to authenticated using (to_id = (select auth.uid()) or from_id = (select auth.uid()));
create policy "conductor saluda" on public.letsgo_greetings
  for insert to authenticated with check (from_id = (select auth.uid()));

create function public.letsgo_before_greeting() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_driver public.letsgo_drivers;
begin
  select * into v_driver from public.letsgo_drivers where id = new.from_id;
  if v_driver.banned then raise exception 'letsgo_banned'; end if;
  new.from_name := coalesce(v_driver.nickname, 'Conductor');
  new.from_avatar := coalesce(v_driver.avatar, '🙂');
  new.created_at := now();
  if (select count(*) from public.letsgo_greetings where from_id = new.from_id and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'letsgo_rate_limit';
  end if;
  return new;
end $$;
create trigger letsgo_before_greeting before insert on public.letsgo_greetings
  for each row execute function public.letsgo_before_greeting();

create function public.letsgo_after_greeting() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.letsgo_ping('letsgo:user:' || new.to_id::text, 'greeting');
  return null;
end $$;
create trigger letsgo_after_greeting after insert on public.letsgo_greetings
  for each row execute function public.letsgo_after_greeting();

-- ---------------------------------------------------------------- notas de voz (bucket privado)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('letsgo-audio', 'letsgo-audio', false, 1048576, array['audio/mp4', 'audio/m4a', 'audio/aac', 'audio/x-m4a'])
on conflict (id) do nothing;

create policy "letsgo audio: conductor sube en su carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'letsgo-audio' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "letsgo audio: conductores escuchan" on storage.objects
  for select to authenticated using (bucket_id = 'letsgo-audio');
create policy "letsgo audio: autor o equipo borra" on storage.objects
  for delete to authenticated
  using (bucket_id = 'letsgo-audio' and (split_part(name, '/', 1) = (select auth.uid())::text or (select public.is_staff())));

-- ---------------------------------------------------------------- eliminar mis datos (desde la app)
create function public.letsgo_delete_me() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  delete from public.letsgo_pins where author_id = v_me;
  delete from public.letsgo_greetings where from_id = v_me or to_id = v_me;
  delete from public.letsgo_pin_reports where reporter_id = v_me;
  delete from public.letsgo_pin_votes where voter_id = v_me;
  delete from public.letsgo_drivers where id = v_me;
  delete from auth.users where id = v_me;
end $$;
revoke execute on function public.letsgo_delete_me() from public, anon;
grant execute on function public.letsgo_delete_me() to authenticated;
