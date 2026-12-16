-- Lets Go · Radio de conductores: salas privadas (empresas, flotas, grupos).
--
-- - Cualquier conductor crea hasta 3 salas; cada una tiene un código único (LGM-7K4P) para invitar.
-- - Los miembros se ven en el mapa en tiempo real en todo el país (no por cercanía): al unirse aceptan
--   compartir su ubicación con la sala. Ven también si un miembro pidió ayuda o activó el SOS.
-- - Las salas vencen a los días configurados en el portal (letsgo_config.data.radio.roomDays, 30 por defecto);
--   el dueño puede renovarlas.
-- - El portal ve cuántas salas hay, sus miembros, el dueño y su licencia (columna plan de letsgo_drivers).

-- ---------------------------------------------------------------- dependencias (autosuficiente si 0030 aún no se aplicó)
alter table public.letsgo_pins add column if not exists service text
  check (service in ('tow', 'ambulance', 'police', 'mechanicCar', 'mechanicMoto'));

-- ---------------------------------------------------------------- licencia del conductor (la informa la app)
alter table public.letsgo_drivers add column if not exists plan text check (char_length(plan) <= 24);

-- ---------------------------------------------------------------- tablas
create table if not exists public.letsgo_radio_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^LGM-[A-Z0-9]{4}$'),
  name text not null check (char_length(name) between 2 and 40),
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists letsgo_radio_rooms_owner on public.letsgo_radio_rooms (owner_id);

create table if not exists public.letsgo_radio_members (
  room_id uuid not null references public.letsgo_radio_rooms (id) on delete cascade,
  driver_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (room_id, driver_id)
);
create index if not exists letsgo_radio_members_driver on public.letsgo_radio_members (driver_id);

alter table public.letsgo_radio_rooms enable row level security;
alter table public.letsgo_radio_members enable row level security;

-- ¿Soy miembro de la sala? (security definer: evita la recursión de RLS entre las dos tablas)
create or replace function public.letsgo_is_room_member(p_room uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.letsgo_radio_members where room_id = p_room and driver_id = auth.uid())
$$;

drop policy if exists "miembros ven su sala" on public.letsgo_radio_rooms;
create policy "miembros ven su sala" on public.letsgo_radio_rooms
  for select to authenticated using (public.letsgo_is_room_member(id) or (select public.is_staff()));
drop policy if exists "equipo borra salas" on public.letsgo_radio_rooms;
create policy "equipo borra salas" on public.letsgo_radio_rooms
  for delete to authenticated using ((select public.is_staff()));
drop policy if exists "miembros ven a los demas miembros" on public.letsgo_radio_members;
create policy "miembros ven a los demas miembros" on public.letsgo_radio_members
  for select to authenticated using (public.letsgo_is_room_member(room_id) or (select public.is_staff()));
-- Crear, unirse, salir, cerrar y renovar: solo por las funciones de abajo.

-- ---------------------------------------------------------------- utilidades
create or replace function public.letsgo_room_days() returns integer
language sql stable security definer set search_path = public as $$
  select least(365, greatest(1, coalesce((select (data -> 'radio' ->> 'roomDays')::integer from public.letsgo_config where id = 1), 30)))
$$;

-- "lgm 7k4p", "LGM-7K4P" o "7K4P" → "LGM-7K4P"
create or replace function public.letsgo_room_code(p_text text) returns text
language sql immutable as $$
  select 'LGM-' || right(regexp_replace(upper(coalesce(p_text, '')), '[^A-Z0-9]', '', 'g'), 4)
$$;

create or replace function public.letsgo_check_driver() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.letsgo_drivers where id = auth.uid() and banned) then raise exception 'letsgo_banned'; end if;
end $$;

-- ---------------------------------------------------------------- crear, unirse, salir, cerrar, renovar
create or replace function public.letsgo_room_create(p_name text)
returns table (id uuid, code text, name text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_room public.letsgo_radio_rooms;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';  -- sin 0/O ni 1/I/L
begin
  perform public.letsgo_check_driver();
  if (select count(*) from public.letsgo_radio_rooms r where r.owner_id = auth.uid() and r.expires_at > now()) >= 3 then
    raise exception 'letsgo_room_limit';
  end if;
  loop
    v_code := 'LGM-';
    for i in 1..4 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    exit when not exists (select 1 from public.letsgo_radio_rooms r where r.code = v_code);
  end loop;
  insert into public.letsgo_radio_rooms (code, name, owner_id, expires_at)
    values (v_code, left(trim(p_name), 40), auth.uid(), now() + make_interval(days => public.letsgo_room_days()))
    returning * into v_room;
  insert into public.letsgo_radio_members (room_id, driver_id, role) values (v_room.id, auth.uid(), 'owner');
  return query select v_room.id, v_room.code, v_room.name, v_room.expires_at;
end $$;

create or replace function public.letsgo_room_join(p_code text)
returns table (id uuid, code text, name text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_room public.letsgo_radio_rooms;
begin
  perform public.letsgo_check_driver();
  select * into v_room from public.letsgo_radio_rooms r
    where r.code = public.letsgo_room_code(p_code) and r.expires_at > now();
  if v_room.id is null then raise exception 'letsgo_room_not_found'; end if;
  if not exists (select 1 from public.letsgo_radio_members m where m.room_id = v_room.id and m.driver_id = auth.uid())
     and (select count(*) from public.letsgo_radio_members m where m.room_id = v_room.id) >= 200 then
    raise exception 'letsgo_room_full';
  end if;
  insert into public.letsgo_radio_members (room_id, driver_id) values (v_room.id, auth.uid())
    on conflict do nothing;
  return query select v_room.id, v_room.code, v_room.name, v_room.expires_at;
end $$;

-- Un miembro sale. El dueño no sale: cierra la sala.
create or replace function public.letsgo_room_leave(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.letsgo_radio_rooms r where r.id = p_room and r.owner_id = auth.uid()) then
    raise exception 'letsgo_room_owner_leave';
  end if;
  delete from public.letsgo_radio_members where room_id = p_room and driver_id = auth.uid();
end $$;

-- El dueño quita a un miembro.
create or replace function public.letsgo_room_remove(p_room uuid, p_driver uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.letsgo_radio_rooms r where r.id = p_room and r.owner_id = auth.uid()) then
    raise exception 'letsgo_room_not_owner';
  end if;
  delete from public.letsgo_radio_members where room_id = p_room and driver_id = p_driver and role <> 'owner';
end $$;

create or replace function public.letsgo_room_close(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.letsgo_radio_rooms where id = p_room and owner_id = auth.uid();
  if not found then raise exception 'letsgo_room_not_owner'; end if;
end $$;

create or replace function public.letsgo_room_renew(p_room uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_expires timestamptz;
begin
  update public.letsgo_radio_rooms
    set expires_at = greatest(expires_at, now()) + make_interval(days => public.letsgo_room_days())
    where id = p_room and owner_id = auth.uid()
    returning expires_at into v_expires;
  if v_expires is null then raise exception 'letsgo_room_not_owner'; end if;
  return v_expires;
end $$;

-- ---------------------------------------------------------------- lecturas
create or replace function public.letsgo_my_rooms()
returns table (id uuid, code text, name text, owner_id uuid, is_owner boolean, members integer,
               created_at timestamptz, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.code, r.name, r.owner_id, r.owner_id = auth.uid(),
         (select count(*)::integer from public.letsgo_radio_members m2 where m2.room_id = r.id),
         r.created_at, r.expires_at
  from public.letsgo_radio_rooms r
  join public.letsgo_radio_members m on m.room_id = r.id and m.driver_id = auth.uid()
  where r.expires_at > now()
  order by r.created_at
$$;

-- Miembros con su última ubicación (en todo el país) y si pidieron ayuda o activaron el SOS.
create or replace function public.letsgo_room_members(p_room uuid)
returns table (driver_id uuid, nickname text, avatar text, vehicle text, color text, role text,
               latitude double precision, longitude double precision, heading real, speed real, updated_at timestamptz,
               sos boolean, help_pin uuid, help_subtype text, help_service text)
language sql stable security definer set search_path = public as $$
  select m.driver_id, d.nickname, d.avatar, d.vehicle, d.color, m.role,
         d.latitude, d.longitude, d.heading, d.speed, d.updated_at,
         coalesce(d.sos, false), h.id, h.subtype, h.service
  from public.letsgo_radio_members m
  join public.letsgo_radio_rooms r on r.id = m.room_id and r.expires_at > now()
  left join public.letsgo_drivers d on d.id = m.driver_id
  left join lateral (
    select p.id, p.subtype, p.service from public.letsgo_pins p
    where p.author_id = m.driver_id and p.incident = 'help' and p.expires_at > now() and not p.hidden
    order by p.created_at desc limit 1
  ) h on true
  where m.room_id = p_room and public.letsgo_is_room_member(p_room)
    and not coalesce(d.banned, false)
$$;

revoke execute on function public.letsgo_room_create(text) from public, anon;
revoke execute on function public.letsgo_room_join(text) from public, anon;
revoke execute on function public.letsgo_room_leave(uuid) from public, anon;
revoke execute on function public.letsgo_room_remove(uuid, uuid) from public, anon;
revoke execute on function public.letsgo_room_close(uuid) from public, anon;
revoke execute on function public.letsgo_room_renew(uuid) from public, anon;
revoke execute on function public.letsgo_my_rooms() from public, anon;
revoke execute on function public.letsgo_room_members(uuid) from public, anon;
revoke execute on function public.letsgo_is_room_member(uuid) from public, anon;
grant execute on function public.letsgo_room_create(text) to authenticated;
grant execute on function public.letsgo_room_join(text) to authenticated;
grant execute on function public.letsgo_room_leave(uuid) to authenticated;
grant execute on function public.letsgo_room_remove(uuid, uuid) to authenticated;
grant execute on function public.letsgo_room_close(uuid) to authenticated;
grant execute on function public.letsgo_room_renew(uuid) to authenticated;
grant execute on function public.letsgo_my_rooms() to authenticated;
grant execute on function public.letsgo_room_members(uuid) to authenticated;
grant execute on function public.letsgo_is_room_member(uuid) to authenticated;
