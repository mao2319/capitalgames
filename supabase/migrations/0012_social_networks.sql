-- Redes sociales como lista editable en /admin (Instagram, TikTok, Facebook, YouTube, etc.).
-- Cada red es { "name": "Facebook", "url": "https://…" }. Los campos instagram y tiktok anteriores se conservan,
-- pero ahora se leen de la lista; aquí se convierten en sus dos primeros elementos.

update public.site_settings
set value = value || jsonb_build_object(
  'items',
  jsonb_build_array(
    jsonb_build_object('name', 'Instagram', 'url', coalesce(value ->> 'instagram', 'https://instagram.com/capital.games.colombia')),
    jsonb_build_object('name', 'TikTok',    'url', coalesce(value ->> 'tiktok',    'https://tiktok.com/@capital.games.colombia'))
  )
)
where key = 'social' and not (value ? 'items');
