import { z } from "zod";

/**
 * Configuración remota de la app iOS Lets Go MyCar (secciones, apps e iconos).
 * Debe coincidir con LetsGoConfig en la app (MyTube/Core/Store/RemoteConfig.swift).
 * Sin dependencias del servidor: la usa también el formulario del panel.
 */

export const SECTIONS = [
  { key: "apps", title: "Apps", hint: "YouTube, Spotify, Netflix… (las apps vinculadas)" },
  { key: "map", title: "Navegación · Lets Go Map", hint: "Mapa con rutas, reportes y recompensas" },
  { key: "radio", title: "Radio", hint: "Emisoras en vivo por ciudad" },
  { key: "karaoke", title: "Karaoke", hint: "Canciones de Apple Music en versión karaoke" },
  { key: "utilities", title: "Utilidades", hint: "Calculadora por voz, calendario, tiempo, brújula y gastos" },
  { key: "games", title: "Juegos", hint: "Los 14 juegos de voz" },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];

/** Apps que trae la app por defecto (el portal puede apagarlas o cambiar su icono). */
export const DEFAULT_APPS = [
  { host: "youtube.com", name: "YouTube" },
  { host: "music.youtube.com", name: "YouTube Music" },
  { host: "spotify.com", name: "Spotify" },
  { host: "deezer.com", name: "Deezer" },
  { host: "music.apple.com", name: "Apple Music" },
  { host: "music.amazon.com", name: "Amazon Music" },
  { host: "primevideo.com", name: "Prime Video" },
  { host: "tiktok.com", name: "TikTok" },
  { host: "instagram.com", name: "Instagram" },
  { host: "x.com", name: "X" },
] as const;

export const SECTION_ICONS = [
  { key: "map", title: "Navegación" },
  { key: "radio", title: "Radio" },
  { key: "karaoke", title: "Karaoke" },
] as const;

export const GAMES = [
  { key: "trivia", title: "Trivia en familia" }, { key: "millionaire", title: "Rumbo al billón" },
  { key: "genie", title: "Genio adivino" }, { key: "hangman", title: "Ahorcado" },
  { key: "song", title: "Adivina la canción" }, { key: "film", title: "Adivina la película" },
  { key: "radio", title: "Adivina la radio" }, { key: "animals", title: "Detective de animales" },
  { key: "ispy", title: "Veo veo" }, { key: "boom", title: "Boom" },
  { key: "rps", title: "Piedra, papel o tijera" }, { key: "words", title: "Palabras encadenadas" },
  { key: "jokes", title: "Chistes" }, { key: "audiobooks", title: "Audiolibros" },
] as const;

/** Ruta de un icono subido al bucket "media" (carpeta letsgo/). */
const iconPath = z.string().trim().max(200).refine((v) => v === "" || (/^letsgo\/[A-Za-z0-9._/-]+$/.test(v) && !v.includes("..")), "Icono no válido.");

/** Monedas y diamantes de Lets Go Map. */
const rewardsSchema = z.object({
  enabled: z.boolean(),
  spacing: z.number({ error: "Escribe cada cuántos metros aparece una recompensa." }).int().min(100, "Mínimo 100 metros.").max(10000, "Máximo 10.000 metros."),
  diamondEvery: z.number({ error: "Escribe cada cuántas recompensas sale un diamante." }).int().min(1, "Mínimo 1.").max(100, "Máximo 100."),
});

/** Radioteléfono: cuánto duran los reportes de voz en la sala y en el mapa. */
const radioSchema = z.object({
  reportMinutes: z.number({ error: "Escribe cuántos minutos duran los reportes de voz." }).int().min(5, "Mínimo 5 minutos.").max(240, "Máximo 240 minutos."),
  /** Días que dura una sala privada antes de vencer (se edita en «Salas de radio»; la base usa el mismo valor). */
  roomDays: z.number({ error: "Escribe cuántos días dura una sala." }).int().min(1, "Mínimo 1 día.").max(365, "Máximo 365 días.").optional(),
});

/** Soporte: WhatsApp del botón de ayuda de la app (solo dígitos, con indicativo del país). */
export const DEFAULT_SUPPORT_WHATSAPP = "573016226348";
export const DEFAULT_SUPPORT_EMAIL = "mauricio.campos.oviedo@gmail.com";
const supportSchema = z.object({
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "")).pipe(
    z.string().min(8, "El WhatsApp debe tener entre 8 y 15 dígitos, con el indicativo (ej. 573016226348).").max(15, "El WhatsApp debe tener entre 8 y 15 dígitos."),
  ),
  /** Correo de «Soporte y sugerencias» en Configuración de la app. */
  email: z.string().trim().toLowerCase().email("Escribe un correo de soporte válido.").max(120).optional(),
});

export const configSchema = z.object({
  rewards: rewardsSchema,
  radio: radioSchema.optional(),
  support: supportSchema.optional(),
  sections: z.object({ apps: z.boolean(), map: z.boolean(), radio: z.boolean(), karaoke: z.boolean(), utilities: z.boolean().default(true), games: z.boolean() }),
  apps: z.array(z.object({
    host: z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Dominio no válido."),
    enabled: z.boolean(),
    icon: iconPath.optional(),
  })).max(60),
  icons: z.object({ map: iconPath.optional(), radio: iconPath.optional(), karaoke: iconPath.optional() }),
  games: z.record(z.string(), iconPath).optional(),
});
export type LetsGoConfigData = z.infer<typeof configSchema>;

export const DEFAULT_CONFIG: LetsGoConfigData = {
  sections: { apps: true, map: true, radio: true, karaoke: true, utilities: true, games: true },
  apps: DEFAULT_APPS.map((app) => ({ host: app.host, enabled: true, icon: "" })),
  icons: { map: "", radio: "", karaoke: "" },
  games: {},
  rewards: { enabled: false, spacing: 300, diamondEvery: 5 },
  radio: { reportMinutes: 30, roomDays: 30 },
  support: { whatsapp: DEFAULT_SUPPORT_WHATSAPP, email: DEFAULT_SUPPORT_EMAIL },
};

/** Mezcla lo guardado con los valores por defecto (apps nuevas aparecen activas). */
export function withDefaults(raw: unknown): LetsGoConfigData {
  const parsed = configSchema.partial().safeParse(raw);
  const data = parsed.success ? parsed.data : {};
  const apps = [...(data.apps ?? [])];
  for (const app of DEFAULT_APPS) {
    if (!apps.some((a) => a.host === app.host)) apps.push({ host: app.host, enabled: true, icon: "" });
  }
  return {
    sections: { ...DEFAULT_CONFIG.sections, ...(data.sections ?? {}) },
    apps,
    icons: { ...DEFAULT_CONFIG.icons, ...(data.icons ?? {}) },
    games: data.games ?? {},
    rewards: data.rewards ?? DEFAULT_CONFIG.rewards,
    radio: { reportMinutes: 30, roomDays: 30, ...(data.radio ?? {}) },
    support: { whatsapp: data.support?.whatsapp || DEFAULT_SUPPORT_WHATSAPP, email: data.support?.email || DEFAULT_SUPPORT_EMAIL },
  };
}
