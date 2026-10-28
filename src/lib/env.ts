import { z } from "zod";

// Variables públicas: se leen en el navegador. Las demás solo existen en el servidor.
const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().optional(), // si falta, src/lib/site.ts usa el dominio de Vercel
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  CONTACT_TO_EMAIL: z.email(),
  CONTACT_FROM_EMAIL: z.string().min(3),
});

// Next.js solo sustituye NEXT_PUBLIC_* cuando se acceden por nombre completo.
export const publicEnv = () =>
  publicSchema.parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

export const serverEnv = () => serverSchema.parse(process.env);
