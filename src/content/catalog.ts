import type { Locale } from "@/i18n/config";

type L = Record<Locale, string>;

export type Product = {
  id: "patria" | "ventas" | "dom" | "pos" | "seg";
  slug: string;
  name: string;
  color: string;
  /** Letra del botón del control. START es el juego y A, B, X, Y son los productos 365. */
  key: "START" | "A" | "B" | "X" | "Y";
  category: L;
  tagline: L;
};

// Orden del control y de la rotación del hero. Cuando el panel de administración esté conectado,
// esta lista sale de la tabla `products` de Supabase (mismos campos); ver supabase/migrations/0004.
export const PRODUCTS: readonly Product[] = [
  {
    id: "patria", slug: "patria-milagro-game", name: "Patria Milagro Game", color: "#E5352B", key: "START",
    category: { es: "Juegos y entretenimiento", en: "Games & entertainment" },
    tagline: { es: "Nuestro juego propio.", en: "Our own game." },
  },
  {
    id: "ventas", slug: "ventas365-market", name: "Ventas365 Market", color: "#D9924A", key: "A",
    category: { es: "Comercio", en: "Commerce" },
    tagline: { es: "Tienda y mercado en línea para vender.", en: "Online store and marketplace to sell." },
  },
  {
    id: "dom", slug: "domicilios365", name: "Domicilios365", color: "#E6C98A", key: "B",
    category: { es: "Comercio", en: "Commerce" },
    tagline: { es: "Pedidos y entregas a domicilio.", en: "Orders and home delivery." },
  },
  {
    id: "pos", slug: "negocios365-pos", name: "Negocios365 Sistema POS", color: "#8AD7DC", key: "X",
    category: { es: "Gestión", en: "Management" },
    tagline: { es: "Punto de venta para tu negocio.", en: "Point of sale for your business." },
  },
  {
    id: "seg", slug: "cotizador-seguros365", name: "Cotizador Seguros365", color: "#4A78E8", key: "Y",
    category: { es: "Seguros", en: "Insurance" },
    tagline: { es: "Cotiza seguros desde un solo lugar.", en: "Get insurance quotes in one place." },
  },
];

/** Descripciones largas de la lista de Plataforma 365. */
export const PLATFORM_ROWS = [
  { group: "commerce", ids: ["ventas", "dom"] },
  { group: "management", ids: ["pos"] },
  { group: "insurance", ids: ["seg"] },
] as const;

export const PLATFORM_DETAIL: Record<string, L> = {
  ventas: { es: "Tienda y mercado en línea para vender tus productos.", en: "Online store and marketplace to sell your products." },
  dom: { es: "Pedidos y entregas a domicilio, de principio a fin.", en: "Orders and home delivery, start to finish." },
  pos: { es: "Punto de venta para llevar el día a día de tu negocio.", en: "Point of sale to run your business day to day." },
  seg: { es: "Cotiza seguros desde un solo lugar.", en: "Get insurance quotes in one place." },
};

export const SERVICE_COLORS = ["#E5352B", "#19B5FF", "#19C39A"] as const;
export const STEP_COLORS = ["#19B5FF", "#19C39A", "#FF5CA8"] as const;
