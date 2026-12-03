-- Lets Go Map: responder con texto o voz a mensajes, notas de voz y solicitudes de ayuda, e historial de mis reportes.

alter table public.letsgo_help_messages alter column body drop not null;
alter table public.letsgo_help_messages add column if not exists audio_path text
  check (audio_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.m4a$');
alter table public.letsgo_help_messages add constraint letsgo_help_messages_content
  check (body is not null or audio_path is not null);

-- Se responde a solicitudes de ayuda, mensajes y notas de voz vigentes.
drop policy "conductores leen el chat de ayuda vigente" on public.letsgo_help_messages;
create policy "conductores leen respuestas vigentes" on public.letsgo_help_messages
  for select to authenticated using (
    (select public.is_staff())
    or (not hidden and exists (
      select 1 from public.letsgo_pins p
      where p.id = pin_id and (p.incident = 'help' or p.kind in ('chat', 'audio')) and p.expires_at > now() and not p.hidden))
  );
drop policy "conductor escribe en el chat de ayuda" on public.letsgo_help_messages;
create policy "conductor responde" on public.letsgo_help_messages
  for insert to authenticated with check (
    author_id = (select auth.uid())
    -- La nota de voz debe estar en su propia carpeta.
    and (audio_path is null or split_part(audio_path, '/', 1) = (select auth.uid())::text)
    and exists (
      select 1 from public.letsgo_pins p
      where p.id = pin_id and (p.incident = 'help' or p.kind in ('chat', 'audio')) and p.expires_at > now() and not p.hidden)
  );

create or replace function public.letsgo_before_help_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_driver public.letsgo_drivers;
  v_text text;
begin
  select * into v_driver from public.letsgo_drivers where id = new.author_id;
  if v_driver.banned then raise exception 'letsgo_banned'; end if;
  new.author_name := coalesce(v_driver.nickname, 'Conductor');
  new.author_avatar := coalesce(v_driver.avatar, '🙂');
  new.created_at := now();
  new.reports := 0;
  new.hidden := false;
  if (select count(*) from public.letsgo_help_messages where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'letsgo_rate_limit';
  end if;
  v_text := lower(translate(coalesce(new.body, ''), 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
  if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
    raise exception 'letsgo_blocked_words';
  end if;
  return new;
end $$;

-- Aviso a la zona, al autor del reporte y a quienes ya respondieron.
create or replace function public.letsgo_after_help_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_pin public.letsgo_pins;
  v_user uuid;
begin
  select * into v_pin from public.letsgo_pins where id = new.pin_id;
  if v_pin.id is not null then
    perform public.letsgo_ping('letsgo:cell:' || floor(v_pin.latitude * 5)::int || ':' || floor(v_pin.longitude * 5)::int, 'help');
    for v_user in
      select v_pin.author_id union
      select m.author_id from public.letsgo_help_messages m where m.pin_id = new.pin_id
      limit 30
    loop
      if v_user <> new.author_id then
        perform public.letsgo_ping('letsgo:user:' || v_user::text, 'help');
      end if;
    end loop;
  end if;
  return null;
end $$;

-- Historial de mis reportes (también los vencidos). Va en una función para no mostrar vencidos en el mapa.
create or replace function public.letsgo_my_pins() returns setof public.letsgo_pins
language sql stable security definer set search_path = public as $$
  select * from public.letsgo_pins where author_id = auth.uid() order by created_at desc limit 100
$$;
revoke execute on function public.letsgo_my_pins() from public, anon;
grant execute on function public.letsgo_my_pins() to authenticated;
