-- SOS en vivo: un conductor pide ayuda y la comunidad ve su vehículo moviéndose en tiempo real,
-- con sus datos (apodo, vehículo y placa si decide compartirla) y cuántos van en camino.

-- 1) Campos SOS en la presencia del conductor (viajan con su ubicación en vivo).
alter table public.letsgo_drivers
  add column if not exists sos boolean not null default false,
  add column if not exists sos_message text check (char_length(sos_message) <= 160),
  add column if not exists sos_plate text check (char_length(sos_plate) <= 12),
  add column if not exists sos_since timestamptz,
  add column if not exists sos_helpers integer not null default 0;

-- 2) La búsqueda de conductores cercanos ahora devuelve el estado SOS. Además, un conductor
--    en SOS sigue visible hasta 15 minutos aunque esté detenido (emergencia).
create or replace function public.letsgo_nearby_drivers(p_lat double precision, p_lng double precision, p_radius_m double precision default 15000)
returns table (id uuid, nickname text, avatar text, vehicle text, color text,
               latitude double precision, longitude double precision, heading real, speed real,
               sos boolean, sos_message text, sos_plate text, sos_helpers integer)
language sql stable security definer set search_path = public as $$
  select d.id, d.nickname, d.avatar, d.vehicle, d.color, d.latitude, d.longitude, d.heading, d.speed,
         d.sos, d.sos_message, d.sos_plate, d.sos_helpers
  from public.letsgo_drivers d
  where not d.banned
    and (d.updated_at > now() - interval '3 minutes'
         or (d.sos and d.sos_since > now() - interval '15 minutes'))
    and (d.sharing or d.sos)
    and d.latitude between p_lat - p_radius_m / 111000.0 and p_lat + p_radius_m / 111000.0
    and d.longitude between p_lng - p_radius_m / (111000.0 * greatest(cos(radians(p_lat)), 0.1))
                        and p_lng + p_radius_m / (111000.0 * greatest(cos(radians(p_lat)), 0.1))
    and d.id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  limit 200
$$;
revoke execute on function public.letsgo_nearby_drivers(double precision, double precision, double precision) from public, anon;
grant execute on function public.letsgo_nearby_drivers(double precision, double precision, double precision) to authenticated;

-- 3) Activar o cancelar el SOS propio. Al activarlo se fuerza "sharing" para que lo vean moverse.
create or replace function public.letsgo_sos_set(p_on boolean, p_message text default null, p_plate text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_on then
    update public.letsgo_drivers
      set sos = true, sos_message = nullif(left(coalesce(p_message, ''), 160), ''),
          sos_plate = nullif(left(coalesce(p_plate, ''), 12), ''),
          sos_since = now(), sos_helpers = 0, sharing = true, updated_at = now()
      where id = auth.uid();
  else
    update public.letsgo_drivers
      set sos = false, sos_message = null, sos_plate = null, sos_since = null, updated_at = now()
      where id = auth.uid();
  end if;
end;
$$;
revoke execute on function public.letsgo_sos_set(boolean, text, text) from public, anon;
grant execute on function public.letsgo_sos_set(boolean, text, text) to authenticated;

-- 4) "Voy a ayudar": suma un ayudante al SOS de otro conductor (solo si está activo).
create or replace function public.letsgo_sos_help(p_id uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  update public.letsgo_drivers
    set sos_helpers = sos_helpers + 1
    where id = p_id and sos
    returning sos_helpers into v_count;
  return coalesce(v_count, 0);
end;
$$;
revoke execute on function public.letsgo_sos_help(uuid) from public, anon;
grant execute on function public.letsgo_sos_help(uuid) to authenticated;
