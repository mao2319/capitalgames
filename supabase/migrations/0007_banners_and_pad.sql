-- 1) Imágenes de banner de cada producto (las que se ven en el portátil y el teléfono del inicio).
--    Se guarda la ruta dentro del bucket público "media"; se suben desde /admin.
alter table public.products
  add column banner_desktop text
    check (banner_desktop is null or (banner_desktop ~ '^products/[A-Za-z0-9._/-]+$' and banner_desktop !~ '\.\.')),
  add column banner_mobile text
    check (banner_mobile is null or (banner_mobile ~ '^products/[A-Za-z0-9._/-]+$' and banner_mobile !~ '\.\.'));

comment on column public.products.banner_desktop is 'Imagen del banner de escritorio (16:10 recomendado). Ruta en el bucket media.';
comment on column public.products.banner_mobile  is 'Imagen del banner móvil (9:18 recomendado). Ruta en el bucket media.';

-- 2) Botones del control remoto del inicio: a qué producto abre cada uno.
create table public.pad_buttons (
  button text primary key check (button in ('START', 'A', 'B', 'X', 'Y')),
  product_id uuid references public.products (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Un producto no puede estar en dos botones a la vez. La comprobación se hace al terminar la operación
-- (diferida), para poder intercambiar dos productos entre botones de una sola vez.
alter table public.pad_buttons
  add constraint pad_buttons_product_key unique (product_id) deferrable initially deferred;

create trigger set_updated_at before update on public.pad_buttons
  for each row execute function public.set_updated_at();

alter table public.pad_buttons enable row level security;

create policy "publico lee botones" on public.pad_buttons
  for select to anon, authenticated using (true);
create policy "equipo crea botones" on public.pad_buttons
  for insert to authenticated with check ((select public.is_staff()));
create policy "equipo edita botones" on public.pad_buttons
  for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "equipo borra botones" on public.pad_buttons
  for delete to authenticated using ((select public.is_staff()));

-- Asignación por defecto: START = el juego; A, B, X, Y = productos de Plataforma 365.
insert into public.pad_buttons (button, product_id)
select v.button, p.id
from (values
  ('START', 'patria-milagro-game'),
  ('A', 'ventas365-market'),
  ('B', 'domicilios365'),
  ('X', 'negocios365-pos'),
  ('Y', 'cotizador-seguros365')
) as v (button, slug)
left join public.products p on p.slug = v.slug;

-- 3) Botones de contacto del inicio: texto (ES/EN) y enlace. Se editan en /admin (solo administradores).
--    Si un campo queda vacío, el sitio usa su texto o enlace por defecto.
insert into public.site_settings (key, value) values (
  'cta',
  jsonb_build_object(
    'hero_whatsapp', jsonb_build_object(
      'label_es', 'Escríbenos por WhatsApp',
      'label_en', 'Message us on WhatsApp',
      'url', 'https://wa.me/573016226348'),
    'contact', jsonb_build_object(
      'title_es', 'Hablemos desde Bogotá',
      'title_en', 'Let''s talk from Bogotá',
      'label_es', 'Escríbenos por WhatsApp',
      'label_en', 'Message us on WhatsApp',
      'url', 'https://wa.me/573016226348')))
on conflict (key) do nothing;
