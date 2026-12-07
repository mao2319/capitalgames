import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

// Buscadores y agentes de IA pueden leer todo el sitio público; el panel queda fuera.
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent", "Amazonbot"];

export default function robots(): MetadataRoute.Robots {
  const rule = { allow: "/", disallow: ["/admin", "/viaje"] };
  return { rules: [{ userAgent: "*", ...rule }, { userAgent: AI_BOTS, ...rule }], sitemap: abs("/sitemap.xml") };
}
