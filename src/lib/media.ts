/** URL pública de una imagen subida desde /admin (bucket "media" de Supabase Storage). */
export function mediaUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}
