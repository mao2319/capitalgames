-- Capital Games Colombia: esquema base.
-- Textos bilingües en columnas *_es / *_en. Contenido público = status 'published'.

create type public.content_status as enum ('draft', 'published');
create type public.staff_role as enum ('admin', 'editor');
create type public.lead_status as enum ('new', 'contacted', 'closed', 'spam');
create type public.category_kind as enum ('service', 'product');

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- personas
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.staff_role not null default 'editor',
  created_at timestamptz not null default now()
);

-- Quién es equipo. security definer para poder leer profiles sin que la política se llame a sí misma.
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('admin', 'editor')
  );
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------- medios
create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,                 -- ruta dentro del bucket "media"
  alt_es text,
  alt_en text,
  width integer,
  height integer,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- categorías
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.category_kind not null,
  parent_id uuid references public.categories (id) on delete set null,
  name_es text not null,
  name_en text not null,
  description_es text,
  description_en text,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_kind_order_idx on public.categories (kind, sort_order);
create index categories_parent_idx on public.categories (parent_id);

-- ---------------------------------------------------------------- servicios
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid references public.categories (id) on delete set null,
  name_es text not null,
  name_en text not null,
  summary_es text,
  summary_en text,
  body_es text,                               -- Markdown
  body_en text,
  cover_media_id uuid references public.media (id) on delete set null,
  featured boolean not null default false,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_status_order_idx on public.services (status, sort_order);
create index services_category_idx on public.services (category_id);

-- ---------------------------------------------------------------- productos
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  tagline_es text,
  tagline_en text,
  body_es text,
  body_en text,
  planet text,                                -- planeta del home orbital (marte, jupiter...)
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  demo_url text,
  store_url text,
  cover_media_id uuid references public.media (id) on delete set null,
  featured boolean not null default false,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_order_idx on public.products (status, sort_order);
create index products_category_idx on public.products (category_id);

create table public.product_features (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  text_es text not null,
  text_en text not null,
  sort_order integer not null default 0
);
create index product_features_product_idx on public.product_features (product_id, sort_order);

-- ---------------------------------------------------------------- juegos
create table public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  summary_es text,
  summary_en text,
  body_es text,
  body_en text,
  trailer_url text,
  platforms text[] not null default '{}',
  cover_media_id uuid references public.media (id) on delete set null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index games_status_order_idx on public.games (status, sort_order);

-- Galería de imágenes de cualquier ficha (producto, juego, servicio o artículo).
create table public.entity_media (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('product', 'game', 'service', 'post')),
  entity_id uuid not null,
  media_id uuid not null references public.media (id) on delete cascade,
  sort_order integer not null default 0,
  unique (entity_type, entity_id, media_id)
);
create index entity_media_entity_idx on public.entity_media (entity_type, entity_id, sort_order);

-- ---------------------------------------------------------------- blog
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_es text not null,
  title_en text,
  excerpt_es text,
  excerpt_en text,
  body_es text,
  body_en text,
  cover_media_id uuid references public.media (id) on delete set null,
  tags text[] not null default '{}',
  author_id uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published_idx on public.posts (published_at desc) where status = 'published';

-- ---------------------------------------------------------------- clientes y testimonios
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text,
  logo_media_id uuid references public.media (id) on delete set null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete set null,
  quote_es text not null,
  quote_en text,
  author_name text not null,
  author_role text,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- contactos (leads)
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (phone is null or char_length(phone) <= 40),
  company text check (company is null or char_length(company) <= 120),
  interest text,                              -- slug del servicio o producto
  message text not null check (char_length(message) between 1 and 4000),
  locale text not null default 'es' check (locale in ('es', 'en')),
  source text,
  status public.lead_status not null default 'new',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_status_created_idx on public.leads (status, created_at desc);

-- ---------------------------------------------------------------- SEO y ajustes
create table public.page_seo (
  id uuid primary key default gen_random_uuid(),
  page_key text not null unique,              -- 'home', 'servicios', 'productos'...
  title_es text,
  title_en text,
  description_es text,
  description_en text,
  og_media_id uuid references public.media (id) on delete set null,
  noindex boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- updated_at automático
do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'services', 'products', 'games', 'posts', 'clients',
    'testimonials', 'leads', 'page_seo', 'site_settings'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
