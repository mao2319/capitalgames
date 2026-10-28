-- Contenido inicial. Todo se puede editar después desde /admin.
-- No hay clientes, testimonios, cifras ni capturas: eso lo carga el equipo con material real.

-- ---------------------------------------------------------------- categorías
insert into public.categories (slug, kind, name_es, name_en, description_es, description_en, sort_order) values
  ('juegos-y-entretenimiento', 'service', 'Juegos y entretenimiento', 'Games & entertainment',
   'Diseñamos y programamos juegos propios y para otras marcas.',
   'We design and program our own games and games for other brands.', 10),
  ('software-a-la-medida', 'service', 'Software a la medida', 'Custom software',
   'Sistemas construidos alrededor de la forma en que trabaja tu negocio.',
   'Systems built around the way your business works.', 20),
  ('apps-moviles', 'service', 'Aplicaciones móviles', 'Mobile apps',
   'Aplicaciones nativas para dispositivos Apple y Android.',
   'Native apps for Apple and Android devices.', 30),
  ('juegos', 'product', 'Juegos', 'Games', null, null, 10),
  ('plataforma-365', 'product', 'Plataforma 365', 'Platform 365',
   'Software listo para usar, para vender, entregar, cobrar y cotizar.',
   'Ready-to-use software to sell, deliver, charge and quote.', 20);

insert into public.categories (slug, kind, parent_id, name_es, name_en, sort_order)
select v.slug, 'product', p.id, v.name_es, v.name_en, v.sort_order
from (values
  ('comercio', 'Comercio', 'Commerce', 10),
  ('gestion', 'Gestión', 'Management', 20),
  ('seguros', 'Seguros', 'Insurance', 30)
) as v (slug, name_es, name_en, sort_order)
cross join (select id from public.categories where slug = 'plataforma-365') as p;

-- ---------------------------------------------------------------- servicios
insert into public.services (slug, category_id, name_es, name_en, summary_es, summary_en, sort_order, status)
select v.slug, c.id, v.name_es, v.name_en, v.summary_es, v.summary_en, v.sort_order, 'published'
from (values
  ('desarrollo-de-juegos', 'juegos-y-entretenimiento', 'Desarrollo de juegos', 'Game development',
   'Del concepto al lanzamiento: diseño, programación y publicación de juegos.',
   'From concept to launch: game design, programming and publishing.', 10),
  ('juegos-y-entretenimiento', 'juegos-y-entretenimiento', 'Juegos y entretenimiento', 'Games & entertainment',
   'Experiencias de juego y entretenimiento digital.',
   'Digital games and entertainment experiences.', 20),
  ('juegos-para-empresas', 'juegos-y-entretenimiento', 'Juegos para empresas', 'Games for companies',
   'Juegos a la medida para marcas, campañas y equipos.',
   'Custom games for brands, campaigns and teams.', 30),
  ('software-a-la-medida', 'software-a-la-medida', 'Software a la medida', 'Custom software',
   'Software hecho para tu proceso, no al revés.',
   'Software built for your process, not the other way round.', 40),
  ('apps-apple', 'apps-moviles', 'Aplicaciones para dispositivos Apple', 'Apps for Apple devices',
   'Aplicaciones para iPhone y iPad.',
   'Apps for iPhone and iPad.', 50),
  ('apps-android', 'apps-moviles', 'Aplicaciones para dispositivos Android', 'Apps for Android devices',
   'Aplicaciones para teléfonos y tabletas Android.',
   'Apps for Android phones and tablets.', 60)
) as v (slug, cat, name_es, name_en, summary_es, summary_en, sort_order)
join public.categories c on c.slug = v.cat;

-- ---------------------------------------------------------------- productos (cada uno es un planeta del home)
insert into public.products (slug, category_id, name, tagline_es, tagline_en, planet, color, sort_order, featured, status)
select v.slug, c.id, v.name, v.tagline_es, v.tagline_en, v.planet, v.color, v.sort_order, true, 'published'
from (values
  ('ventas365-market', 'comercio', 'Ventas365 Market',
   'Tienda y mercado en línea para vender tus productos.',
   'Online store and marketplace to sell your products.', 'jupiter', '#D9924A', 10),
  ('domicilios365', 'comercio', 'Domicilios365',
   'Pedidos y entregas a domicilio, de principio a fin.',
   'Orders and home delivery, start to finish.', 'saturno', '#E6C98A', 20),
  ('negocios365-pos', 'gestion', 'Negocios365 Sistema POS',
   'Punto de venta para llevar el día a día de tu negocio.',
   'Point of sale to run your business day to day.', 'urano', '#8AD7DC', 30),
  ('cotizador-seguros365', 'seguros', 'Cotizador Seguros365',
   'Cotiza seguros desde un solo lugar.',
   'Get insurance quotes in one place.', 'neptuno', '#4A78E8', 40),
  ('patria-milagro-game', 'juegos', 'Patria Milagro Game',
   'Nuestro juego propio.',
   'Our own game.', 'marte', '#E5352B', 5)
) as v (slug, cat, name, tagline_es, tagline_en, planet, color, sort_order)
join public.categories c on c.slug = v.cat;

-- ---------------------------------------------------------------- juego
insert into public.games (slug, name, summary_es, summary_en, sort_order, status) values
  ('patria-milagro-game', 'Patria Milagro Game',
   'Nuestro juego propio. Es la prueba de que sabemos hacer lo que le vendemos a otros.',
   'Our own game. Proof that we can build what we sell to others.', 10, 'published');

-- ---------------------------------------------------------------- ajustes públicos
insert into public.site_settings (key, value) values
  ('contact', jsonb_build_object(
    'whatsapp', '573016226348',
    'whatsapp_display', '+57 301 622 6348',
    'email', 'mauricio.campos.oviedo@gmail.com',
    'city', 'Bogotá DC',
    'country', 'Colombia')),
  ('social', jsonb_build_object(
    'instagram', 'https://instagram.com/capital.games.colombia',
    'tiktok', 'https://tiktok.com/@capital.games.colombia',
    'handle', '@capital.games.colombia'));

-- ---------------------------------------------------------------- SEO
insert into public.page_seo (page_key, title_es, title_en, description_es, description_en) values
  ('home', 'Capital Games Colombia',
   'Capital Games Colombia',
   'Estudio de Bogotá que desarrolla juegos y software a la medida, con productos 365 listos para tu negocio.',
   'A studio in Bogotá that builds games and custom software, with ready-to-use 365 products for your business.');
