import { DEFAULT_SUPPORT_EMAIL, DEFAULT_SUPPORT_WHATSAPP } from "@/lib/letsgo-config";
import { getLetsGoConfig } from "@/lib/letsgo-config-server";
import { mediaUrl } from "@/lib/media";

/**
 * Configuración pública de la app iOS Lets Go MyCar: secciones visibles, apps activas e iconos.
 *   GET /api/letsgo/config.json
 * Los iconos se devuelven como URL públicas del bucket "media".
 */
export async function GET() {
  const { version, data } = await getLetsGoConfig();
  const url = (path?: string) => (path ? mediaUrl(path) : null);
  const body = {
    version,
    sections: data.sections,
    apps: data.apps.map((app) => ({ host: app.host, enabled: app.enabled, icon: url(app.icon) })),
    icons: { map: url(data.icons.map), radio: url(data.icons.radio), karaoke: url(data.icons.karaoke) },
    rewards: data.rewards,
    // Duración de los reportes de voz y de las salas privadas de la Radio de conductores.
    radio: { reportMinutes: data.radio?.reportMinutes ?? 30, roomDays: data.radio?.roomDays ?? 30 },
    // WhatsApp del botón de ayuda de la app.
    support: { whatsapp: data.support?.whatsapp ?? DEFAULT_SUPPORT_WHATSAPP, email: data.support?.email ?? DEFAULT_SUPPORT_EMAIL },
    games: Object.fromEntries(Object.entries(data.games ?? {}).filter(([, path]) => !!path).map(([key, path]) => [key, mediaUrl(path)])),
  };
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
