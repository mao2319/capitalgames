-- Lets Go MyCar: chat de texto en vivo de la Radio, en las salas públicas por ciudad y en las privadas.
-- - Canal: 'city-<ciudad>' (cualquier conductor) o 'room-<uuid>' (solo miembros de esa sala, 0031).
-- - Entrega al instante por el canal de datos de LiveKit (la app avisa al publicar); esta tabla guarda las
--   últimas 24 h para quien entra después o no tiene la radio abierta, y permite denunciar y moderar.
-- - Mismas reglas de la comunidad: suspendidos fuera, palabras bloqueadas, límite de envíos.
-- - Con 3 denuncias un mensaje se oculta hasta revisarlo en el panel (requisito de Apple).
-- Requiere 0031. Se puede aplicar varias veces sin error.

create table if not exists public.letsgo_channel_messages (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel ~ '^(city-[a-z]{3,20}|room-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$'),
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default 'Conductor',
  author_avatar text not null default '',
  body text not null check (char_length(btrim(body)) between 1 and 280),
  reports integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists letsgo_channel_messages_recent on public.letsgo_channel_messages (channel, created_at desc);

create table if not exists public.letsgo_channel_message_flags (
  message_id uuid not null references public.letsgo_channel_messages (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);

-- ¿Puede el conductor leer y escribir en ese canal?
create or replace function public.letsgo_can_use_channel(p_channel text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_channel like 'city-%' then auth.uid() is not null
    when p_channel like 'room-%' then exists (
      select 1 from public.letsgo_radio_members m join public.letsgo_radio_rooms r on r.id = m.room_id
      where m.room_id = substring(p_channel from 6)::uuid and m.driver_id = auth.uid() and r.expires_at > now())
    else false
  end
$$;
revoke execute on function public.letsgo_can_use_channel(text) from public, anon;
grant execute on function public.letsgo_can_use_channel(text) to authenticated;

alter table public.letsgo_channel_messages enable row level security;
drop policy if exists "canal lee" on public.letsgo_channel_messages;
create policy "canal lee" on public.letsgo_channel_messages
  for select to authenticated using (
    (created_at > now() - interval '24 hours' and (not hidden or author_id = (select auth.uid()))
      and public.letsgo_can_use_channel(channel))
    or (select public.is_staff())
  );
drop policy if exists "canal escribe" on public.letsgo_channel_messages;
create policy "canal escribe" on public.letsgo_channel_messages
  for insert to authenticated with check (author_id = (select auth.uid()) and public.letsgo_can_use_channel(channel));
drop policy if exists "autor o equipo borra" on public.letsgo_channel_messages;
create policy "autor o equipo borra" on public.letsgo_channel_messages
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "equipo modera" on public.letsgo_channel_messages;
create policy "equipo modera" on public.letsgo_channel_messages
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
revoke all on public.letsgo_channel_messages from anon;

alter table public.letsgo_channel_message_flags enable row level security;
drop policy if exists "conductor denuncia" on public.letsgo_channel_message_flags;
create policy "conductor denuncia" on public.letsgo_channel_message_flags
  for insert to authenticated with check (
    reporter_id = (select auth.uid())
    and exists (select 1 from public.letsgo_channel_messages m
                where m.id = message_id and m.author_id <> (select auth.uid()) and public.letsgo_can_use_channel(m.channel))
  );
drop policy if exists "equipo ve denuncias del canal" on public.letsgo_channel_message_flags;
create policy "equipo ve denuncias del canal" on public.letsgo_channel_message_flags
  for select to authenticated using ((select public.is_staff()));
revoke all on public.letsgo_channel_message_flags from anon;

create or replace function public.letsgo_before_channel_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_text text;
  v_driver record;
begin
  select nickname, avatar, banned into v_driver from public.letsgo_drivers where id = new.author_id;
  if coalesce(v_driver.banned, false) then raise exception 'letsgo_banned'; end if;
  if (select count(*) from public.letsgo_channel_messages where author_id = new.author_id and created_at > now() - interval '5 minutes') >= 20 then
    raise exception 'letsgo_rate_limit';
  end if;
  v_text := lower(translate(new.body, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
  if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
    raise exception 'letsgo_blocked_words';
  end if;
  new.body := btrim(new.body);
  new.author_name := left(coalesce(nullif(v_driver.nickname, ''), 'Conductor'), 24);
  new.author_avatar := left(coalesce(v_driver.avatar, ''), 40);
  new.created_at := now();
  new.reports := 0;
  new.hidden := false;
  -- De vez en cuando, limpieza de lo viejo (sin depender de tareas programadas).
  if random() < 0.02 then
    delete from public.letsgo_channel_messages where created_at < now() - interval '7 days' and reports = 0;
  end if;
  return new;
end $$;
drop trigger if exists letsgo_before_channel_message on public.letsgo_channel_messages;
create trigger letsgo_before_channel_message before insert on public.letsgo_channel_messages
  for each row execute function public.letsgo_before_channel_message();

create or replace function public.letsgo_after_channel_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.letsgo_channel_messages
     set reports = reports + 1, hidden = hidden or reports + 1 >= 3
   where id = new.message_id;
  return null;
end $$;
drop trigger if exists letsgo_after_channel_flag on public.letsgo_channel_message_flags;
create trigger letsgo_after_channel_flag after insert on public.letsgo_channel_message_flags
  for each row execute function public.letsgo_after_channel_flag();
