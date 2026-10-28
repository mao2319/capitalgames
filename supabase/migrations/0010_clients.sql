-- "Nuestros clientes": cada cliente tiene logo, nombre y reseña (en español e inglés). Se administra en /admin/clientes.
-- La tabla clients ya existía (migración 0001) con RLS: el público lee los publicados y el equipo gestiona todo.

alter table public.clients
  add column logo_path text
    check (logo_path is null or (logo_path ~ '^clients/[A-Za-z0-9._/-]+$' and logo_path !~ '\.\.')),
  add column review_es text,
  add column review_en text;

comment on column public.clients.logo_path is 'Logo del cliente: ruta en el bucket público media (carpeta clients/).';
comment on column public.clients.review_es is 'Reseña del cliente en español.';
comment on column public.clients.review_en is 'Reseña del cliente en inglés (si falta, se muestra la de español).';

-- La nueva sección entra en el orden del inicio, justo antes de Contacto.
update public.site_settings
set value = jsonb_set(
  value, '{order}',
  (
    select jsonb_agg(x order by ord)
    from (
      select e as x, o as ord from jsonb_array_elements_text(value -> 'order') with ordinality as t(e, o) where e <> 'contact'
      union all
      select 'clients', 900
      union all
      select 'contact', 1000
    ) s
  )
)
where key = 'layout' and not (value -> 'order') ? 'clients';

-- Título y texto de la sección, y su enlace en el menú.
insert into public.site_settings (key, value) values (
  'clients',
  jsonb_build_object(
    'title_es', 'Nuestros clientes',
    'title_en', 'Our clients',
    'lead_es',  'Lo que dicen de trabajar con nosotros.',
    'lead_en',  'What they say about working with us.')
)
on conflict (key) do nothing;

update public.site_settings
set value = value || jsonb_build_object('clients_es', 'Clientes', 'clients_en', 'Clients')
where key = 'nav';
