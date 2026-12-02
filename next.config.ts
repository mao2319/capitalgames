import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Imágenes de banner subidas desde /admin al bucket público "media" de Supabase.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/media/**" }],
  },
  partialPrefetching: true,
  // El dominio provisional lleva al definitivo. /api queda fuera: la app iOS Lets Go MyCar la consume desde allí.
  redirects: async () => [{
    source: "/:path((?!api/).*)",
    has: [{ type: "host", value: "capitalgames\.vercel\.app" }],
    destination: "https://capitalgamescolombia.com/:path",
    permanent: true,
  }],
  // Versión Markdown de cada página para agentes de IA: /es/nosotros.md, /en/index.md…
  rewrites: async () => ({
    beforeFiles: [{ source: "/:lang(es|en)/:path(.*)\\.md", destination: "/api/md/:lang/:path" }],
    afterFiles: [], fallback: [],
  }),
};

export default nextConfig;
