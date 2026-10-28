import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/** Cliente anónimo para leer contenido publicado. No usa cookies, así que sirve para páginas estáticas. */
export function createPublicClient() {
  const env = publicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
}
