-- Tipo de pantalla de ejemplo que se muestra en el hero para un producto, mientras no tenga una captura real.
-- Los productos nuevos creados desde /admin eligen uno de estos tipos.

alter table public.products
  add column screen text not null default 'store'
  check (screen in ('game', 'store', 'delivery', 'pos', 'form'));

update public.products set screen = 'game'     where slug = 'patria-milagro-game';
update public.products set screen = 'store'    where slug = 'ventas365-market';
update public.products set screen = 'delivery' where slug = 'domicilios365';
update public.products set screen = 'pos'      where slug = 'negocios365-pos';
update public.products set screen = 'form'     where slug = 'cotizador-seguros365';
