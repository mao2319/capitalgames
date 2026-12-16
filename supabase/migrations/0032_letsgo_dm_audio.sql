-- Lets Go MyCar: notas de voz en el chat privado (p. ej. entre miembros de una sala privada de radio).
-- - El audio va al bucket privado letsgo-audio (0018), en la carpeta de quien lo envía: <uid>/<uuid>.m4a.
-- - Un mensaje lleva texto, audio o ambos; nunca ninguno.
-- - La bandeja (letsgo_my_threads) devuelve last_body vacío para un audio: la app muestra «Nota de voz».
-- Se puede aplicar varias veces sin error.

alter table public.letsgo_direct_messages add column if not exists audio_path text;

alter table public.letsgo_direct_messages alter column body drop not null;
alter table public.letsgo_direct_messages drop constraint if exists letsgo_direct_messages_body_check;
alter table public.letsgo_direct_messages drop constraint if exists letsgo_dm_body_check;
alter table public.letsgo_direct_messages drop constraint if exists letsgo_dm_audio_path_check;
alter table public.letsgo_direct_messages drop constraint if exists letsgo_dm_content_check;
alter table public.letsgo_direct_messages add constraint letsgo_dm_body_check
  check (body is null or char_length(btrim(body)) between 1 and 500);
alter table public.letsgo_direct_messages add constraint letsgo_dm_audio_path_check
  check (audio_path is null or audio_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.m4a$');
alter table public.letsgo_direct_messages add constraint letsgo_dm_content_check
  check (body is not null or audio_path is not null);

-- Mismo trigger de 0027, más: el audio debe estar en la carpeta del remitente y no se puede cambiar después.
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
    if new.audio_path is not null and split_part(new.audio_path, '/', 1) <> new.from_id::text then
      raise exception 'letsgo_bad_audio';
    end if;
    if new.body is not null then
      v_text := lower(translate(new.body, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
      if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
        raise exception 'letsgo_blocked_words';
      end if;
      new.body := nullif(btrim(new.body), '');
    end if;
    new.created_at := now();
    new.read_at := null;
    new.reports := 0;
    new.hidden := false;
  elsif not public.is_staff() then
    new.id := old.id;
    new.from_id := old.from_id;
    new.to_id := old.to_id;
    new.body := old.body;
    new.audio_path := old.audio_path;
    new.created_at := old.created_at;
    if coalesce(current_setting('letsgo.dm', true), 'off') <> 'on' then
      new.reports := old.reports;
      new.hidden := old.hidden;
    end if;
  end if;
  return new;
end $$;

-- Bandeja: igual que 0027, con last_body vacío ('') cuando el último mensaje es solo audio.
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
  select l.other, coalesce(d.nickname, 'Conductor'), coalesce(d.avatar, ''), coalesce(l.body, ''), l.created_at, l.from_me,
         (select count(*)::integer from mine x where x.other = l.other and x.to_id = auth.uid() and x.read_at is null)
  from last l left join public.letsgo_drivers d on d.id = l.other
  order by l.created_at desc
  limit 100
$$;
revoke execute on function public.letsgo_my_threads() from public, anon;
grant execute on function public.letsgo_my_threads() to authenticated;
