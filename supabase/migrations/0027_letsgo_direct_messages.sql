-- Lets Go MyCar: chat privado entre conductores y bandeja de lo recibido (mensajes y estrellas).
-- - Solo el remitente y el destinatario leen la conversación; el equipo ve solo lo denunciado.
-- - Mismas reglas que la comunidad: suspendidos fuera, palabras bloqueadas y límite de envíos.
-- - Con 3 denuncias un mensaje se oculta hasta revisarlo en el panel (requisito de Apple).
-- - Aviso por Realtime al destinatario (evento 'dm', sin datos: la app recarga).

create table public.letsgo_direct_messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  read_at timestamptz,
  reports integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create index letsgo_dm_pair on public.letsgo_direct_messages (least(from_id, to_id), greatest(from_id, to_id), created_at desc);
create index letsgo_dm_to on public.letsgo_direct_messages (to_id, created_at desc);

alter table public.letsgo_direct_messages enable row level security;
create policy "participantes leen su chat" on public.letsgo_direct_messages
  for select to authenticated using (
    ((from_id = (select auth.uid()) or to_id = (select auth.uid())) and (not hidden or from_id = (select auth.uid())))
    or (select public.is_staff())
  );
create policy "conductor escribe" on public.letsgo_direct_messages
  for insert to authenticated with check (from_id = (select auth.uid()));
-- El destinatario solo puede marcar como leído (el trigger impide cambiar lo demás).
create policy "destinatario marca leido" on public.letsgo_direct_messages
  for update to authenticated using (to_id = (select auth.uid()) or (select public.is_staff()))
  with check (to_id = (select auth.uid()) or (select public.is_staff()));
create policy "autor o equipo borra" on public.letsgo_direct_messages
  for delete to authenticated using (from_id = (select auth.uid()) or (select public.is_staff()));
revoke all on public.letsgo_direct_messages from anon;

create or replace function public.letsgo_before_dm() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_text text;
begin
  if tg_op = 'INSERT' then
    if (select banned from public.letsgo_drivers where id = new.from_id) then raise exception 'letsgo_banned'; end if;
    if not exists (select 1 from public.letsgo_drivers where id = new.to_id and not banned) then raise exception 'letsgo_unknown_driver'; end if;
    if (select count(*) from public.letsgo_direct_messages where from_id = new.from_id and created_at > now() - interval '10 minutes') >= 30 then
      raise exception 'letsgo_rate_limit';
    end if;
    v_text := lower(translate(new.body, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
    if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
      raise exception 'letsgo_blocked_words';
    end if;
    new.body := btrim(new.body);
    new.created_at := now();
    new.read_at := null;
    new.reports := 0;
    new.hidden := false;
  elsif not public.is_staff() then
    new.id := old.id;
    new.from_id := old.from_id;
    new.to_id := old.to_id;
    new.body := old.body;
    new.created_at := old.created_at;
    if coalesce(current_setting('letsgo.dm', true), 'off') <> 'on' then
      new.reports := old.reports;
      new.hidden := old.hidden;
    end if;
  end if;
  return new;
end $$;
create trigger letsgo_before_dm before insert or update on public.letsgo_direct_messages
  for each row execute function public.letsgo_before_dm();

create or replace function public.letsgo_after_dm() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.letsgo_ping('letsgo:user:' || new.to_id::text, 'dm');
  return null;
end $$;
create trigger letsgo_after_dm after insert on public.letsgo_direct_messages
  for each row execute function public.letsgo_after_dm();

-- ---------------------------------------------------------------- denuncias de mensajes
create table public.letsgo_direct_message_flags (
  message_id uuid not null references public.letsgo_direct_messages (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);
alter table public.letsgo_direct_message_flags enable row level security;
-- Solo quien recibió el mensaje puede denunciarlo.
create policy "destinatario denuncia" on public.letsgo_direct_message_flags
  for insert to authenticated with check (
    reporter_id = (select auth.uid())
    and exists (select 1 from public.letsgo_direct_messages m where m.id = message_id and m.to_id = (select auth.uid()))
  );
create policy "equipo ve denuncias de chat" on public.letsgo_direct_message_flags
  for select to authenticated using ((select public.is_staff()));
create policy "equipo revisa denuncias de chat" on public.letsgo_direct_message_flags
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

create or replace function public.letsgo_after_dm_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('letsgo.dm', 'on', true);
  -- Una sola persona recibe el mensaje: con su denuncia ya se oculta y queda para revisión.
  update public.letsgo_direct_messages set reports = reports + 1, hidden = true where id = new.message_id;
  perform set_config('letsgo.dm', 'off', true);
  return null;
end $$;
create trigger letsgo_after_dm_flag after insert on public.letsgo_direct_message_flags
  for each row execute function public.letsgo_after_dm_flag();

-- ---------------------------------------------------------------- bandeja
-- Conversaciones: el otro conductor (apodo y avatar públicos), último mensaje y sin leer.
create or replace function public.letsgo_my_threads()
returns table (other_id uuid, other_name text, other_avatar text, last_body text, last_at timestamptz, last_from_me boolean, unread integer)
language sql stable security definer set search_path = public as $$
  with mine as (
    select m.*, case when m.from_id = auth.uid() then m.to_id else m.from_id end as other
    from public.letsgo_direct_messages m
    where (m.from_id = auth.uid() or m.to_id = auth.uid()) and (not m.hidden or m.from_id = auth.uid())
  ), last as (
    select distinct on (other) other, body, created_at, from_id = auth.uid() as from_me from mine order by other, created_at desc
  )
  select l.other, coalesce(d.nickname, 'Conductor'), coalesce(d.avatar, ''), l.body, l.created_at, l.from_me,
         (select count(*)::integer from mine x where x.other = l.other and x.to_id = auth.uid() and x.read_at is null)
  from last l left join public.letsgo_drivers d on d.id = l.other
  order by l.created_at desc
  limit 100
$$;
revoke execute on function public.letsgo_my_threads() from public, anon;
grant execute on function public.letsgo_my_threads() to authenticated;

-- Estrellas recibidas con quién las dio (apodo y avatar públicos).
create or replace function public.letsgo_my_received_stars()
returns table (id uuid, from_id uuid, from_name text, from_avatar text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, s.from_id, coalesce(d.nickname, 'Conductor'), coalesce(d.avatar, ''), s.created_at
  from public.letsgo_stars s left join public.letsgo_drivers d on d.id = s.from_id
  where s.to_id = auth.uid()
  order by s.created_at desc
  limit 100
$$;
revoke execute on function public.letsgo_my_received_stars() from public, anon;
grant execute on function public.letsgo_my_received_stars() to authenticated;

-- Perfil público de un conductor para abrir un chat (apodo y avatar; nunca ubicación ni correo).
create or replace function public.letsgo_driver_card(p_id uuid)
returns table (id uuid, nickname text, avatar text, vehicle text, stars integer)
language sql stable security definer set search_path = public as $$
  select d.id, d.nickname, d.avatar, d.vehicle, d.stars from public.letsgo_drivers d where d.id = p_id and not d.banned
$$;
revoke execute on function public.letsgo_driver_card(uuid) from public, anon;
grant execute on function public.letsgo_driver_card(uuid) to authenticated;
