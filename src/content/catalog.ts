import type { Locale } from "@/i18n/config";
import type { Fit } from "@/lib/fit";

type L = Record<Locale, string>;

/** Tipo de pantalla de ejemplo del hero (mientras el producto no tenga una captura real). */
export const SCREEN_TYPES = [
  { value: "store", label: "Tienda en línea" },
  { value: "delivery", label: "Pedidos y entregas" },
  { value: "pos", label: "Punto de venta" },
  { value: "form", label: "Formulario o cotizador" },
  { value: "game", label: "Videojuego" },
] as const;
export type ScreenType = (typeof SCREEN_TYPES)[number]["value"];

export type HomeCategory = {
  slug: string;
  parent: string | null;
  name: L;
  sort: number;
};

/** Un producto tal como se muestra en el home. Viene de la tabla `products` (se edita en /admin). */
export type HomeProduct = {
  slug: string;
  name: string;
  color: string;
  tagline: L;
  /** Enlace al portal del producto; null = el botón abre WhatsApp. */
  url: string | null;
  screen: ScreenType;
  category: HomeCategory;
  /** Rutas en el bucket "media" de las imágenes de banner (se suben en /admin). */
  bannerDesktop: string | null;
  bannerMobile: string | null;
  /** Encuadre (zoom y posición) de cada banner, definido en /admin. null = centrado y relleno. */
  bannerDesktopFit: Fit | null;
  bannerMobileFit: Fit | null;
  /** Destino del clic en el banner; si es null se usa `url`. */
  bannerUrl: string | null;
  /** Orden definido en /admin (menor = primero). */
  order: number;
};

export const PLATFORM_SLUG = "plataforma-365";
export const GAMES_SLUG = "juegos";

const CATS: Record<string, HomeCategory> = {
  juegos: { slug: "juegos", parent: null, name: { es: "Juegos", en: "Games" }, sort: 10 },
  comercio: { slug: "comercio", parent: PLATFORM_SLUG, name: { es: "Comercio", en: "Commerce" }, sort: 10 },
  gestion: { slug: "gestion", parent: PLATFORM_SLUG, name: { es: "Gestión", en: "Management" }, sort: 20 },
  seguros: { slug: "seguros", parent: PLATFORM_SLUG, name: { es: "Seguros", en: "Insurance" }, sort: 30 },
};

/**
 * Respaldo: se usa solo si la base de datos no responde. El contenido real vive en Supabase
 * (migraciones 0004 a 0006) y se edita en /admin/productos.
 */
export const FALLBACK_PRODUCTS: readonly HomeProduct[] = ([
  { slug: "patria-milagro-game", name: "Patria Milagro Game", color: "#E5352B", screen: "game", category: CATS.juegos, url: "https://www.patriamilagrogame.com/",
    tagline: { es: "Nuestro juego propio.", en: "Our own game." } },
  { slug: "ventas365-market", name: "Ventas365 Market", color: "#D9924A", screen: "store", category: CATS.comercio, url: "https://ventas365.app",
    tagline: { es: "Tienda y mercado en línea para vender tus productos.", en: "Online store and marketplace to sell your products." } },
  { slug: "domicilios365", name: "Domicilios365", color: "#E6C98A", screen: "delivery", category: CATS.comercio, url: "https://ventas365.app/domicilios",
    tagline: { es: "Pedidos y entregas a domicilio, de principio a fin.", en: "Orders and home delivery, start to finish." } },
  { slug: "negocios365-pos", name: "Negocios365 Sistema POS", color: "#8AD7DC", screen: "pos", category: CATS.gestion, url: "https://ventas365.app/negocios",
    tagline: { es: "Punto de venta para llevar el día a día de tu negocio.", en: "Point of sale to run your business day to day." } },
  { slug: "cotizador-seguros365", name: "Cotizador Seguros365", color: "#4A78E8", screen: "form", category: CATS.seguros, url: "https://seguros365-front.vercel.app/",
    tagline: { es: "Cotiza seguros desde un solo lugar.", en: "Get insurance quotes in one place." } },
] as Omit<HomeProduct, "bannerDesktop" | "bannerMobile" | "bannerDesktopFit" | "bannerMobileFit" | "bannerUrl" | "order">[]).map((p, i) => ({ ...p, bannerDesktop: null, bannerMobile: null, bannerDesktopFit: null, bannerMobileFit: null, bannerUrl: null, order: (i + 1) * 10 }));

export const FALLBACK_SLOTS: PadSlots = { START: 0, A: 1, B: 2, X: 3, Y: 4 };

/** Botones del control remoto del inicio. A cuál producto abre cada uno se configura en /admin/control. */
export const PAD_BUTTONS = ["START", "A", "B", "X", "Y", "L", "R", "L3", "R3"] as const;
export type PadKey = (typeof PAD_BUTTONS)[number];
/** Para cada botón, la posición de su producto en la lista del inicio (los botones sin producto no aparecen). */
export type PadSlots = Partial<Record<PadKey, number>>;

export type HomeData = { products: readonly HomeProduct[]; slots: PadSlots };

export const SERVICE_COLORS = ["#E5352B", "#19B5FF", "#19C39A"] as const;
export const STEP_COLORS = ["#19B5FF", "#19C39A", "#FF5CA8"] as const;
