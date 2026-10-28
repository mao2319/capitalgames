-- Bucket público "media" para imágenes del sitio. Lectura abierta, escritura solo del equipo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do nothing;

create policy "media: lectura publica" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
create policy "media: equipo sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and (select public.is_staff()));
create policy "media: equipo reemplaza" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_staff()))
  with check (bucket_id = 'media' and (select public.is_staff()));
create policy "media: equipo borra" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and (select public.is_staff()));
