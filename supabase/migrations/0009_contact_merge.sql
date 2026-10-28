-- La clave "contact" ya existía (migración 0004) con otros campos, así que el insert de la 0008 no la completó.
-- Se añaden los campos nuevos; lo que ya estuviera guardado tiene prioridad.
update public.site_settings
set value = jsonb_build_object(
    'title_es', 'Hablemos desde Bogotá',
    'title_en', 'Let''s talk from Bogotá',
    'where_es', 'Bogotá DC, Colombia',
    'where_en', 'Bogotá DC, Colombia',
    'btn_label_es', 'Escríbenos por WhatsApp',
    'btn_label_en', 'Message us on WhatsApp',
    'btn_url',      'https://wa.me/573016226348'
  ) || value
where key = 'contact';
