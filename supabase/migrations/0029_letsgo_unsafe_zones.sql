-- Lets Go Map: zonas poco seguras. Un reporte «suspicious» ahora es una zona con radio que dura 24 horas;
-- cada confirmación la renueva 6 horas (máximo 72 h desde ahora) y 3 votos «ya no está» la quitan.
-- La app la dibuja como un círculo y elige rutas que no la atraviesen.

alter table public.letsgo_pins add column if not exists radius_m integer;

-- Igual que en 0021, más: vigencia de 24 h y radio (100–1000 m, 300 por defecto) para las zonas.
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
  new.expires_at := now() + case
    when new.incident = 'help' then interval '3 hours'
    when new.incident = 'suspicious' then interval '24 hours'
    else interval '1 hour'
  end;
  new.radius_m := case
    when new.incident = 'suspicious' then least(1000, greatest(100, coalesce(new.radius_m, 300)))
    else null
  end;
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

-- Igual que en 0021, pero una confirmación de zona insegura la renueva 6 h (sin recortarla a 2 h).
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
          expires_at = case
            when incident = 'suspicious' then least(expires_at + interval '6 hours', now() + interval '72 hours')
            else least(expires_at + interval '15 minutes', created_at + interval '2 hours')
          end
      where id = p_pin and kind = 'incident';
  else
    update public.letsgo_pins
      set dismissals = dismissals + 1,
          expires_at = case when dismissals + 1 >= 3 then now() else expires_at end
      where id = p_pin and kind = 'incident';
  end if;
end $$;
