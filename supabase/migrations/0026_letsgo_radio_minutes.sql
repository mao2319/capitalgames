-- Radioteléfono: los reportes de voz duran 30 minutos por defecto, ajustable en el panel
-- (Configuración › Radioteléfono, de 5 a 240 minutos). Se lee de letsgo_config.data.radio.reportMinutes.

create or replace function public.letsgo_radio_report_minutes() returns integer
language sql stable security definer set search_path = public as $$
  select least(240, greatest(5, coalesce((select (data -> 'radio' ->> 'reportMinutes')::integer from public.letsgo_config where id = 1), 30)))
$$;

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
    new.expires_at := now() + make_interval(mins => public.letsgo_radio_report_minutes());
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
    if coalesce(current_setting('letsgo.radio', true), 'off') <> 'on' then
      new.confirmations := old.confirmations;
      new.reports := old.reports;
      new.hidden := old.hidden;
    end if;
  end if;
  return new;
end $$;

alter table public.letsgo_radio_reports alter column expires_at set default now() + interval '30 minutes';
