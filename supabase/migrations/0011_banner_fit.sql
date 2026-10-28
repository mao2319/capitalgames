-- Encuadre de los banners de cada producto, definido en /admin: posición y zoom de la foto dentro del marco.
-- La foto original no se toca; el sitio aplica estos valores al mostrarla.
--   { "zoom": 1, "x": 0, "y": 0 }   zoom 1 = la foto rellena el marco; x e y = desplazamiento como fracción del marco (-1 a 1)
-- Si es nulo, la foto se centra y rellena el marco.

alter table public.products
  add column banner_desktop_fit jsonb
    check (banner_desktop_fit is null or jsonb_typeof(banner_desktop_fit) = 'object'),
  add column banner_mobile_fit jsonb
    check (banner_mobile_fit is null or jsonb_typeof(banner_mobile_fit) = 'object');

comment on column public.products.banner_desktop_fit is 'Encuadre del banner de escritorio: {zoom, x, y}. Nulo = centrado y relleno.';
comment on column public.products.banner_mobile_fit  is 'Encuadre del banner móvil: {zoom, x, y}. Nulo = centrado y relleno.';
