-- Ficha interna de cada proyecto (lo que se convierte en producto): tecnologías, repositorio, dominios, usuarios y estado.
-- Es información interna: solo la ven y editan los administradores. No guarda contraseñas ni claves de acceso.
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  product_id uuid references public.products (id) on delete set null,
  status text not null default 'development'
    check (status in ('planned', 'development', 'production', 'paused', 'retired')),
  summary text check (summary is null or char_length(summary) <= 600),
  frontend text[] not null default '{}',
  backend text[] not null default '{}',
  databases text[] not null default '{}',
  email_services text[] not null default '{}',
  deploy_platforms text[] not null default '{}',
  github_account text check (github_account is null or char_length(github_account) <= 80),
  repo_url text check (repo_url is null or char_length(repo_url) <= 300),
  production_url text check (production_url is null or char_length(production_url) <= 300),
  -- Listas pequeñas de filas: [{domain, platform, note}], [{name, role, note}], [{name, url, note}], [{name, email, role}]
  domains jsonb not null default '[]' check (jsonb_typeof(domains) = 'array'),
  db_users jsonb not null default '[]' check (jsonb_typeof(db_users) = 'array'),
  admin_modules jsonb not null default '[]' check (jsonb_typeof(admin_modules) = 'array'),
  admins jsonb not null default '[]' check (jsonb_typeof(admins) = 'array'),
  notes text check (notes is null or char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "admin lee proyectos" on public.projects
  for select to authenticated using ((select public.is_admin()));
create policy "admin crea proyectos" on public.projects
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin edita proyectos" on public.projects
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra proyectos" on public.projects
  for delete to authenticated using ((select public.is_admin()));

comment on table public.projects is 'Ficha interna de cada proyecto/producto. Sin contraseñas ni tokens.';

-- Proyectos que ya existen, con lo que se sabe de ellos. El resto de los datos se completa en /admin/proyectos.
insert into public.projects (name, slug, product_id, status, summary, frontend, backend, databases, email_services, deploy_platforms, github_account, repo_url, production_url, domains)
select v.name, v.slug, p.id, v.status, v.summary, v.frontend, v.backend, v.databases, v.email_services, v.deploy_platforms, v.github_account, v.repo_url, v.production_url, v.domains
from (values
  ('Portal Capital Games', 'portal-capital-games', null, 'development',
   'Sitio web de Capital Games Colombia y su panel de administración.',
   array['Next.js', 'React', 'TypeScript']::text[], array['Next.js (servidor)']::text[], array['Supabase']::text[], array['Resend']::text[], array['Vercel']::text[],
   'mao2319', 'https://github.com/mao2319/capitalgames', 'https://capitalgames.vercel.app',
   '[{"domain":"capitalgames.vercel.app","platform":"Vercel","note":"Dominio provisional"}]'::jsonb),
  ('Ventas365', 'ventas365', 'ventas365-market', 'production', 'Plataforma 365: ventas y mercado.',
   '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[], null, null, 'https://ventas365.app',
   '[{"domain":"ventas365.app","platform":"","note":""}]'::jsonb),
  ('Cotizador Seguros365', 'cotizador-seguros365', 'cotizador-seguros365', 'production', 'Cotizador de seguros de Plataforma 365.',
   '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[], array['Vercel']::text[], null, null, 'https://seguros365-front.vercel.app/',
   '[{"domain":"seguros365-front.vercel.app","platform":"Vercel","note":""}]'::jsonb),
  ('Patria Milagro', 'patria-milagro', 'patria-milagro-game', 'production', 'Juego de Capital Games sobre las ciudades de Colombia.',
   '{}'::text[], '{}'::text[], array['Supabase']::text[], '{}'::text[], '{}'::text[], null, null, 'https://www.patriamilagrogame.com/',
   '[{"domain":"patriamilagrogame.com","platform":"","note":""}]'::jsonb)
) as v (name, slug, product_slug, status, summary, frontend, backend, databases, email_services, deploy_platforms, github_account, repo_url, production_url, domains)
left join public.products p on p.slug = v.product_slug;
