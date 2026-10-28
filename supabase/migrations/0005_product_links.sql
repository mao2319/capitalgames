-- Vínculo principal de cada producto: a dónde lleva su botón en el sitio. Se edita desde /admin.

alter table public.products
  add column site_url text
  check (site_url is null or site_url ~* '^https?://[^[:space:]]+$');

comment on column public.products.site_url is
  'Enlace al portal o aplicación del producto (https://...). Si es nulo, el botón abre WhatsApp.';

-- Valores por defecto
update public.products set site_url = 'https://ventas365.app'                   where slug = 'ventas365-market';
update public.products set site_url = 'https://ventas365.app/domicilios'        where slug = 'domicilios365';
update public.products set site_url = 'https://ventas365.app/negocios'          where slug = 'negocios365-pos';
update public.products set site_url = 'https://seguros365-front.vercel.app/'    where slug = 'cotizador-seguros365';
update public.products set site_url = 'https://www.patriamilagrogame.com/'      where slug = 'patria-milagro-game';
