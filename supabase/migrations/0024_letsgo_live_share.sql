-- Lets Go MyCar: compartir el viaje en tiempo real (como Uber).
-- El conductor crea un enlace (el id es aleatorio e imposible de adivinar). Quien tenga el enlace ve,
-- sin iniciar sesión, la posición, la ruta, el destino y la hora de llegada mientras dure el viaje.
-- Nunca se expone quién es el conductor (ni su id ni su correo): solo el apodo que decida mostrar.

create table public.letsgo_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  avatar text not null default '' check (char_length(avatar) <= 40),
  dest_name text check (char_length(dest_name) <= 120),
  dest_lat double precision check (dest_lat between -90 and 90),
  dest_lng double precision check (dest_lng between -180 and 180),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  heading real,
  speed real,
  eta timestamptz,
  remaining_m real,
  -- Ruta: [[lat, lng], ...] simplificada en el iPhone.
  route jsonb check (route is null or (jsonb_typeof(route) = 'array' and jsonb_array_length(route) <= 1500)),
  status text not null default 'active' check (status in ('active', 'arrived', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);

create index letsgo_shares_owner on public.letsgo_shares (owner_id, created_at desc);
create index letsgo_shares_expires on public.letsgo_shares (expires_at);

alter table public.letsgo_shares enable row level security;

-- Solo el dueño ve y cambia sus enlaces por la API normal. Los demás leen con letsgo_shared_trip().
create policy "dueño lee sus viajes compartidos" on public.letsgo_shares
  for select to authenticated using (owner_id = auth.uid());
create policy "dueño crea viajes compartidos" on public.letsgo_shares
  for insert to authenticated with check (owner_id = auth.uid());
create policy "dueño actualiza sus viajes compartidos" on public.letsgo_shares
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "dueño borra sus viajes compartidos" on public.letsgo_shares
  for delete to authenticated using (owner_id = auth.uid());

revoke all on public.letsgo_shares from anon;

-- Reglas que no dependen de la app: máximo 12 horas, no se reactiva un viaje terminado,
-- y al terminar el enlace sigue mostrando "llegó" o "terminó" solo una hora más.
create or replace function public.letsgo_before_share() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.letsgo_shares
        where owner_id = new.owner_id and created_at > now() - interval '1 hour') >= 10 then
      raise exception 'letsgo_rate_limit';
    end if;
    -- Un solo viaje activo por conductor: el anterior se da por terminado.
    update public.letsgo_shares set status = 'ended', expires_at = least(expires_at, now() + interval '1 hour')
      where owner_id = new.owner_id and status = 'active';
    new.created_at := now();
    new.status := 'active';
  else
    new.id := old.id;
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
    if old.status <> 'active' then new.status := old.status; end if;
  end if;
  new.updated_at := now();
  new.expires_at := least(coalesce(new.expires_at, new.created_at + interval '12 hours'), new.created_at + interval '12 hours');
  if new.status <> 'active' then
    new.expires_at := least(new.expires_at, now() + interval '1 hour');
  end if;
  return new;
end $$;

create trigger letsgo_before_share before insert or update on public.letsgo_shares
  for each row execute function public.letsgo_before_share();

-- Lectura pública por enlace: sin owner_id. Devuelve vacío si no existe o ya venció.
create or replace function public.letsgo_shared_trip(p_id uuid)
returns table (
  name text, avatar text, dest_name text, dest_lat double precision, dest_lng double precision,
  lat double precision, lng double precision, heading real, speed real, eta timestamptz, remaining_m real,
  route jsonb, status text, updated_at timestamptz, expires_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select s.name, s.avatar, s.dest_name, s.dest_lat, s.dest_lng, s.lat, s.lng, s.heading, s.speed, s.eta,
         s.remaining_m, s.route, s.status, s.updated_at, s.expires_at
  from public.letsgo_shares s
  where s.id = p_id and s.expires_at > now()
$$;
revoke execute on function public.letsgo_shared_trip(uuid) from public;
grant execute on function public.letsgo_shared_trip(uuid) to anon, authenticated;

-- Limpieza: los vencidos hace más de un día se borran cuando alguien crea un enlace nuevo.
create or replace function public.letsgo_cleanup_shares() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.letsgo_shares where expires_at < now() - interval '1 day';
  return null;
end $$;
create trigger letsgo_cleanup_shares after insert on public.letsgo_shares
  for each statement execute function public.letsgo_cleanup_shares();
