-- Lets Go Map: reportes de persona sospechosa y semáforos, respuestas en todos los reportes y estrellas de reconocimiento.

-- ---------------------------------------------------------------- reportes nuevos
alter table public.letsgo_pins drop constraint if exists letsgo_pins_incident_check;
alter table public.letsgo_pins add constraint letsgo_pins_incident_check
  check (incident in ('traffic','police','accident','hazard','weather','camera','closure','roadside','help','suspicious','trafficLight'));

-- Pico y placa por ciudad, editable en el panel.
alter table public.letsgo_knowledge drop constraint if exists letsgo_knowledge_name_check;
alter table public.letsgo_knowledge add constraint letsgo_knowledge_name_check
  check (name in ('trivia', 'millionaire', 'hangman', 'genie', 'animals', 'films', 'ispy', 'jokes', 'audiobooks', 'tolls', 'picoyplaca'));

-- ---------------------------------------------------------------- respuestas en cualquier reporte vigente
drop policy "conductores leen respuestas vigentes" on public.letsgo_help_messages;
create policy "conductores leen respuestas vigentes" on public.letsgo_help_messages
  for select to authenticated using (
    (select public.is_staff())
    or (not hidden and exists (select 1 from public.letsgo_pins p where p.id = pin_id and p.expires_at > now() and not p.hidden))
  );
drop policy "conductor responde" on public.letsgo_help_messages;
create policy "conductor responde" on public.letsgo_help_messages
  for insert to authenticated with check (
    author_id = (select auth.uid())
    and (audio_path is null or split_part(audio_path, '/', 1) = (select auth.uid())::text)
    and exists (select 1 from public.letsgo_pins p where p.id = pin_id and p.expires_at > now() and not p.hidden)
  );

-- ---------------------------------------------------------------- estrellas de reconocimiento
alter table public.letsgo_drivers add column if not exists stars integer not null default 0;

create table public.letsgo_stars (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  pin_id uuid references public.letsgo_pins (id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
-- Una estrella por conductor y por ayuda (o una sin ayuda asociada).
create unique index letsgo_stars_once on public.letsgo_stars (from_id, to_id, coalesce(pin_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index letsgo_stars_to on public.letsgo_stars (to_id);

alter table public.letsgo_stars enable row level security;
create policy "conductor ve sus estrellas" on public.letsgo_stars
  for select to authenticated using (from_id = (select auth.uid()) or to_id = (select auth.uid()) or (select public.is_staff()));
create policy "conductor da estrellas" on public.letsgo_stars
  for insert to authenticated with check (from_id = (select auth.uid()));

create function public.letsgo_before_star() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select banned from public.letsgo_drivers where id = new.from_id) then raise exception 'letsgo_banned'; end if;
  new.created_at := now();
  if (select count(*) from public.letsgo_stars where from_id = new.from_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'letsgo_rate_limit';
  end if;
  return new;
end $$;
create trigger letsgo_before_star before insert on public.letsgo_stars
  for each row execute function public.letsgo_before_star();

create function public.letsgo_after_star() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Marca interna de la transacción: solo esta función puede sumar estrellas.
  perform set_config('letsgo.star', 'on', true);
  update public.letsgo_drivers set stars = stars + 1 where id = new.to_id;
  perform set_config('letsgo.star', 'off', true);
  perform public.letsgo_ping('letsgo:user:' || new.to_id::text, 'star');
  return null;
end $$;
create trigger letsgo_after_star after insert on public.letsgo_stars
  for each row execute function public.letsgo_after_star();

-- El conteo de estrellas solo lo cambia la base.
create or replace function public.letsgo_keep_ban() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_staff() then
    new.banned := coalesce(old.banned, false);
    if coalesce(current_setting('letsgo.star', true), 'off') <> 'on' then
      new.stars := coalesce(old.stars, 0);
    end if;
  end if;
  return new;
end $$;

-- Estrellas de cualquier conductor (para mostrarlas junto a su apodo).
create function public.letsgo_driver_stars(p_ids uuid[]) returns table (id uuid, stars integer)
language sql stable security definer set search_path = public as $$
  select d.id, d.stars from public.letsgo_drivers d where d.id = any(p_ids) limit 200
$$;
revoke execute on function public.letsgo_driver_stars(uuid[]) from public, anon;
grant execute on function public.letsgo_driver_stars(uuid[]) to authenticated;

-- Borrar mis datos también borra mis estrellas.
create or replace function public.letsgo_delete_me() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  delete from public.letsgo_stars where from_id = v_me or to_id = v_me;
  delete from public.letsgo_pins where author_id = v_me;
  delete from public.letsgo_greetings where from_id = v_me or to_id = v_me;
  delete from public.letsgo_pin_reports where reporter_id = v_me;
  delete from public.letsgo_pin_votes where voter_id = v_me;
  delete from public.letsgo_drivers where id = v_me;
  delete from auth.users where id = v_me;
end $$;
