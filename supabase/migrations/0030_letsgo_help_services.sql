-- Lets Go: servicios de ayuda (grúa, ambulancia, policía, taller de carro y de moto) y proveedores.
--
-- - Una solicitud de ayuda puede pedir un servicio. Los proveedores de ese servicio la ven en el mapa,
--   uno la toma y va al sitio; quien pidió ayuda ve su nombre, placa, teléfono y ubicación en vivo.
-- - Registro de proveedores abierto (decisión de producto). El equipo puede darlos de baja (revoked).
-- - Ambulancia y policía no reemplazan a la línea de emergencias: la app pide llamar al 123 primero.
--
-- Autosuficiente: no depende de que la 0029 ya esté aplicada.

-- ---------------------------------------------------------------- columnas
alter table public.letsgo_pins add column if not exists radius_m integer;  -- también en 0029
alter table public.letsgo_pins
  add column if not exists service text
    check (service in ('tow', 'ambulance', 'police', 'mechanicCar', 'mechanicMoto')),
  add column if not exists provider_id uuid references auth.users (id) on delete set null,
  add column if not exists provider_at timestamptz;
create index if not exists letsgo_pins_service on public.letsgo_pins (service) where service is not null;

-- ---------------------------------------------------------------- proveedores
create table if not exists public.letsgo_providers (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  service text not null check (service in ('tow', 'ambulance', 'police', 'mechanicCar', 'mechanicMoto')),
  name text not null check (char_length(name) between 2 and 60),
  plate text check (char_length(plate) <= 12),
  phone text not null check (char_length(phone) between 7 and 20),
  on_duty boolean not null default false,
  revoked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.letsgo_providers enable row level security;

drop policy if exists "proveedor ve su registro" on public.letsgo_providers;
create policy "proveedor ve su registro" on public.letsgo_providers
  for select to authenticated using (id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "proveedor se registra" on public.letsgo_providers;
create policy "proveedor se registra" on public.letsgo_providers
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "proveedor edita su registro" on public.letsgo_providers;
create policy "proveedor edita su registro" on public.letsgo_providers
  for update to authenticated using (id = (select auth.uid()) or (select public.is_staff()))
  with check (id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "proveedor o equipo borra el registro" on public.letsgo_providers;
create policy "proveedor o equipo borra el registro" on public.letsgo_providers
  for delete to authenticated using (id = (select auth.uid()) or (select public.is_staff()));

-- Un proveedor no puede quitarse la baja ni cambiar su id; solo el equipo cambia "revoked".
create or replace function public.letsgo_before_provider() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.revoked := false;
    new.created_at := now();
  elsif not (public.is_staff() or coalesce(auth.role(), '') = 'service_role') then
    new.id := old.id;
    new.revoked := old.revoked;
    new.created_at := old.created_at;
  end if;
  if new.revoked then new.on_duty := false; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists letsgo_before_provider on public.letsgo_providers;
create trigger letsgo_before_provider before insert or update on public.letsgo_providers
  for each row execute function public.letsgo_before_provider();

-- ---------------------------------------------------------------- reglas de la solicitud
-- Igual que en 0029, más: el servicio solo aplica a solicitudes de ayuda y nadie la crea ya asignada.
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
  new.service := case when new.incident = 'help' then new.service else null end;
  new.provider_id := null;
  new.provider_at := null;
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

-- ---------------------------------------------------------------- tomar, liberar y ver el servicio
-- El proveedor (en servicio, del mismo tipo y sin baja) toma una solicitud libre. Queda visible en el mapa.
create or replace function public.letsgo_take_service(p_pin uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_provider public.letsgo_providers;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into v_provider from public.letsgo_providers where id = auth.uid();
  if v_provider.id is null or v_provider.revoked or not v_provider.on_duty then
    raise exception 'letsgo_not_provider';
  end if;
  update public.letsgo_pins
    set provider_id = auth.uid(), provider_at = now()
    where id = p_pin and incident = 'help' and service = v_provider.service
      and provider_id is null and expires_at > now() and not hidden and author_id <> auth.uid();
  if not found then return false; end if;
  -- Quien pidió ayuda debe verlo acercarse.
  update public.letsgo_drivers set sharing = true where id = auth.uid();
  return true;
end $$;
revoke execute on function public.letsgo_take_service(uuid) from public, anon;
grant execute on function public.letsgo_take_service(uuid) to authenticated;

-- El proveedor la suelta, o quien pidió ayuda lo rechaza: la solicitud vuelve a quedar libre.
create or replace function public.letsgo_release_service(p_pin uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.letsgo_pins
    set provider_id = null, provider_at = null
    where id = p_pin and (provider_id = auth.uid() or author_id = auth.uid());
end $$;
revoke execute on function public.letsgo_release_service(uuid) from public, anon;
grant execute on function public.letsgo_release_service(uuid) to authenticated;

-- Solo quien pidió ayuda ve los datos de contacto y la ubicación del proveedor que va en camino.
create or replace function public.letsgo_service_provider(p_pin uuid)
returns table (provider_id uuid, service text, name text, plate text, phone text,
               latitude double precision, longitude double precision, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.service, p.name, p.plate, p.phone, d.latitude, d.longitude, d.updated_at
  from public.letsgo_pins pin
  join public.letsgo_providers p on p.id = pin.provider_id
  left join public.letsgo_drivers d on d.id = p.id
  where pin.id = p_pin and pin.author_id = auth.uid() and pin.expires_at > now()
$$;
revoke execute on function public.letsgo_service_provider(uuid) from public, anon;
grant execute on function public.letsgo_service_provider(uuid) to authenticated;
