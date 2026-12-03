-- Lets Go Map: solicitudes de ayuda (pinchado, varado, sin batería…) con chat, y peajes editables en el panel.

-- ---------------------------------------------------------------- peajes
alter table public.letsgo_knowledge drop constraint if exists letsgo_knowledge_name_check;
alter table public.letsgo_knowledge add constraint letsgo_knowledge_name_check
  check (name in ('trivia', 'millionaire', 'hangman', 'genie', 'animals', 'films', 'ispy', 'jokes', 'audiobooks', 'tolls'));

-- ---------------------------------------------------------------- solicitudes de ayuda
alter table public.letsgo_pins drop constraint if exists letsgo_pins_incident_check;
alter table public.letsgo_pins add constraint letsgo_pins_incident_check
  check (incident in ('traffic','police','accident','hazard','weather','camera','closure','roadside','help'));
alter table public.letsgo_pins add column if not exists urgent boolean not null default false;

-- La ayuda dura 3 horas y hay una sola activa por conductor; lo demás sigue en 1 hora.
create or replace function public.letsgo_before_pin() returns trigger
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
  new.expires_at := now() + case when new.incident = 'help' then interval '3 hours' else interval '1 hour' end;
  new.confirmations := 0;
  new.dismissals := 0;
  new.hidden := false;
  new.urgent := new.urgent and coalesce(new.incident, '') = 'help';
  if (select count(*) from public.letsgo_pins where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'letsgo_rate_limit';
  end if;
  v_text := lower(translate(coalesce(new.body, ''), 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
  if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
    raise exception 'letsgo_blocked_words';
  end if;
  if new.incident = 'help' then
    if exists (select 1 from public.letsgo_pins where author_id = new.author_id and incident = 'help' and expires_at > now()) then
      raise exception 'letsgo_help_active';
    end if;
  end if;
  return new;
end $$;

-- Los votos "ya no está" no cierran una solicitud de ayuda: la cierra quien la pidió.
create or replace function public.letsgo_vote_pin(p_pin uuid, p_still_there boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.letsgo_pins where id = p_pin and incident = 'help') then return; end if;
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

-- ---------------------------------------------------------------- chat de la solicitud
create table public.letsgo_help_messages (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.letsgo_pins (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default 'Conductor',
  author_avatar text not null default '🙂',
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now(),
  reports integer not null default 0,
  hidden boolean not null default false
);
create index letsgo_help_messages_pin on public.letsgo_help_messages (pin_id, created_at);
create index letsgo_help_messages_author on public.letsgo_help_messages (author_id, created_at);

alter table public.letsgo_help_messages enable row level security;
create policy "conductores leen el chat de ayuda vigente" on public.letsgo_help_messages
  for select to authenticated using (
    (select public.is_staff())
    or (not hidden and exists (select 1 from public.letsgo_pins p where p.id = pin_id and p.incident = 'help' and p.expires_at > now() and not p.hidden))
  );
create policy "conductor escribe en el chat de ayuda" on public.letsgo_help_messages
  for insert to authenticated with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.letsgo_pins p where p.id = pin_id and p.incident = 'help' and p.expires_at > now() and not p.hidden)
  );
create policy "autor o equipo borra mensajes de ayuda" on public.letsgo_help_messages
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_staff()));
create policy "equipo modera mensajes de ayuda" on public.letsgo_help_messages
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- Firma, límite (20 por 10 minutos) y palabras bloqueadas.
create function public.letsgo_before_help_message() returns trigger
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
  v_text := lower(translate(new.body, 'áéíóúÁÉÍÓÚ', 'aeiouaeiou'));
  if exists (select 1 from public.letsgo_blocked_words w where v_text ~ ('(^|[^a-zñ])' || w.word || '($|[^a-zñ])')) then
    raise exception 'letsgo_blocked_words';
  end if;
  return new;
end $$;
create trigger letsgo_before_help_message before insert on public.letsgo_help_messages
  for each row execute function public.letsgo_before_help_message();

-- Aviso en vivo a la zona y a quien pidió ayuda (sin datos: la app recarga).
create function public.letsgo_after_help_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_pin public.letsgo_pins;
begin
  select * into v_pin from public.letsgo_pins where id = new.pin_id;
  if v_pin.id is not null then
    perform public.letsgo_ping('letsgo:cell:' || floor(v_pin.latitude * 5)::int || ':' || floor(v_pin.longitude * 5)::int, 'help');
    perform public.letsgo_ping('letsgo:user:' || v_pin.author_id::text, 'help');
  end if;
  return null;
end $$;
create trigger letsgo_after_help_message after insert on public.letsgo_help_messages
  for each row execute function public.letsgo_after_help_message();

-- Reportar un mensaje del chat: uno por conductor; con 3 se oculta hasta que el equipo lo revise.
create table public.letsgo_help_message_reports (
  message_id uuid not null references public.letsgo_help_messages (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);
alter table public.letsgo_help_message_reports enable row level security;

create function public.letsgo_report_help_message(p_message uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.letsgo_help_message_reports (message_id, reporter_id) values (p_message, auth.uid())
  on conflict do nothing;
  if not found then return; end if;
  update public.letsgo_help_messages set reports = reports + 1, hidden = hidden or reports + 1 >= 3 where id = p_message;
end $$;
revoke execute on function public.letsgo_report_help_message(uuid) from public, anon;
grant execute on function public.letsgo_report_help_message(uuid) to authenticated;
