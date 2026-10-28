-- 1) Enlace al que lleva el clic sobre el banner de un producto (vacío = el enlace del propio producto).
alter table public.products
  add column banner_url text
    check (banner_url is null or banner_url ~* '^(https?://|mailto:|tel:|#)[^[:space:]]*$');

comment on column public.products.banner_url is
  'Destino del clic en el banner del inicio. Si es nulo, se usa site_url; si ambos son nulos, el banner no es un enlace.';

-- 2) Textos y orden de las secciones del inicio. Todo se edita en /admin; si falta un valor, el sitio usa el texto por defecto.
--    Cada clave de site_settings es una sección. Los campos bilingües terminan en _es / _en.
insert into public.site_settings (key, value) values
  ('layout', jsonb_build_object(
    'order', jsonb_build_array('services', 'process', 'platform', 'game', 'contact'),
    'hidden', jsonb_build_array())),

  ('nav', jsonb_build_object(
    'services_es', 'Servicios',  'services_en', 'Services',
    'products_es', 'Productos',  'products_en', 'Products',
    'game_es',     'Juego',      'game_en',     'Game',
    'contact_es',  'Contacto',   'contact_en',  'Contact')),

  ('hero', jsonb_build_object(
    'line1_es', 'Hacemos juegos.',
    'line1_en', 'We make games.',
    'line2_es', 'Y software que mantiene tu negocio en órbita.',
    'line2_en', 'And software that keeps your business in orbit.',
    'text_es',  'Estudio de Bogotá, Colombia. Desarrollamos juegos y software a la medida, y tenemos cinco productos listos para vender, entregar y cotizar.',
    'text_en',  'A studio in Bogotá, Colombia. We build games and custom software, and we have five ready-to-use products to sell, deliver and quote.',
    'btn1_label_es', 'Escríbenos por WhatsApp',
    'btn1_label_en', 'Message us on WhatsApp',
    'btn1_url',      'https://wa.me/573016226348',
    'btn2_label_es', 'Ver los productos',
    'btn2_label_en', 'See the products',
    'btn2_url',      '#productos',
    'hint_es', 'Usa los botones o las flechas del teclado.',
    'hint_en', 'Use the buttons or the arrow keys.')),

  ('platform', jsonb_build_object(
    'title_es', 'Plataforma 365',
    'title_en', 'Platform 365',
    'lead_es',  'Software listo para usar, para vender, entregar, cobrar y cotizar.',
    'lead_en',  'Ready-to-use software to sell, deliver, charge and quote.')),

  ('game', jsonb_build_object(
    'text_es', 'Nuestro juego propio. Es la prueba de que sabemos hacer lo que le vendemos a otros.',
    'text_en', 'Our own game. Proof that we can build what we sell to others.',
    'cta_es',  'Quiero saber más',
    'cta_en',  'Tell me more',
    'image',   '')),

  ('process', jsonb_build_object(
    'title_es', 'De tu idea al lanzamiento, en tres pasos',
    'title_en', 'From idea to launch in three steps',
    'steps', jsonb_build_array(
      jsonb_build_object('title_es', 'Hablamos',    'title_en', 'We talk',
        'text_es', 'Nos cuentas qué necesitas por WhatsApp o correo.',     'text_en', 'Tell us what you need over WhatsApp or email.'),
      jsonb_build_object('title_es', 'Diseñamos',   'title_en', 'We design',
        'text_es', 'Definimos alcance, pantallas y propuesta contigo.',    'text_en', 'We define scope, screens and a proposal with you.'),
      jsonb_build_object('title_es', 'Construimos', 'title_en', 'We build',
        'text_es', 'Desarrollamos, probamos y publicamos.',                'text_en', 'We develop, test and publish.')))),

  ('contact', jsonb_build_object(
    'title_es', 'Hablemos desde Bogotá',
    'title_en', 'Let''s talk from Bogotá',
    'where_es', 'Bogotá DC, Colombia',
    'where_en', 'Bogotá DC, Colombia',
    'btn_label_es', 'Escríbenos por WhatsApp',
    'btn_label_en', 'Message us on WhatsApp',
    'btn_url',      'https://wa.me/573016226348',
    'whatsapp',         '573016226348',
    'whatsapp_display', '+57 301 622 6348',
    'email',            'mauricio.campos.oviedo@gmail.com')),

  ('footer', jsonb_build_object(
    'rights_es',   'Capital Games Colombia',
    'rights_en',   'Capital Games Colombia',
    'location_es', 'Bogotá DC, Colombia',
    'location_en', 'Bogotá DC, Colombia'))
on conflict (key) do nothing;
