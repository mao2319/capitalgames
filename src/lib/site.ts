export const SITE = {
  name: "Capital Games Colombia",
  // En Vercel, si no se fija NEXT_PUBLIC_SITE_URL se usa el dominio de producción del proyecto.
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  whatsapp: "573016226348",
  whatsappDisplay: "+57 301 622 6348",
  email: "mauricio.campos.oviedo@gmail.com",
  instagram: "https://instagram.com/capital.games.colombia",
  tiktok: "https://tiktok.com/@capital.games.colombia",
  handle: "@capital.games.colombia",
} as const;

export const whatsappUrl = (text?: string) =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
