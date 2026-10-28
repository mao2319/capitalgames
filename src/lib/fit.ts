/**
 * Encuadre de una foto dentro de su marco: zoom y desplazamiento. Se guarda en la base de datos y se aplica con CSS,
 * así que la foto original no se modifica y el encuadre se puede corregir cuando se quiera.
 * zoom 1 = la foto llena el marco (como "cover"). x e y son fracciones del tamaño del marco que se corre el centro de la foto,
 * por lo que el mismo valor se ve igual en la vista previa del panel y en el sitio. ar es la proporción (ancho/alto) de la foto original.
 * La foto solo se puede mover mientras le sobre imagen: nunca deja bordes vacíos dentro del marco.
 */
export type Fit = { zoom: number; x: number; y: number; ar?: number };

export const DEFAULT_FIT: Fit = { zoom: 1, x: 0, y: 0 };
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 4;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round = (v: number) => Math.round(v * 1000) / 1000;

/** Lee un valor desconocido (por ejemplo, lo que viene de la base de datos) y lo deja dentro de los límites. */
export function parseFit(value: unknown): Fit | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.zoom !== "number" || typeof v.x !== "number" || typeof v.y !== "number") return null;
  if (![v.zoom, v.x, v.y].every(Number.isFinite)) return null;
  const ar = typeof v.ar === "number" && Number.isFinite(v.ar) && v.ar > 0.05 && v.ar < 20 ? v.ar : undefined;
  return normalizeFit({ zoom: v.zoom, x: v.x, y: v.y, ar });
}

export function normalizeFit(f: Fit): Fit {
  const out: Fit = { zoom: round(clamp(f.zoom, ZOOM_MIN, ZOOM_MAX)), x: round(clamp(f.x, -2, 2)), y: round(clamp(f.y, -2, 2)) };
  if (f.ar) out.ar = round(f.ar);
  return out;
}

export const isDefaultFit = (f: Fit | null) =>
  !f || (Math.abs(f.zoom - 1) < 0.001 && Math.abs(f.x) < 0.001 && Math.abs(f.y) < 0.001);

/** Tamaño de la foto con zoom 1 (llenando el marco), como fracción del marco. */
const coverSize = (ar: number, frame: number) => (ar >= frame ? { w: ar / frame, h: 1 } : { w: 1, h: frame / ar });

/** Cuánto se puede mover la foto en cada eje (fracción del marco): solo lo que le sobra. */
export function panLimits(f: Fit, frame: number) {
  if (!f.ar) return { mx: 2, my: 2 };
  const { w, h } = coverSize(f.ar, frame);
  return { mx: Math.max(0, (w * f.zoom - 1) / 2), my: Math.max(0, (h * f.zoom - 1) / 2) };
}

/** Deja el desplazamiento dentro de lo que la foto permite, para que no queden franjas vacías. */
export function constrainFit(f: Fit, frame: number): Fit {
  const { mx, my } = panLimits(f, frame);
  return { ...f, x: round(clamp(f.x, -mx, mx)), y: round(clamp(f.y, -my, my)) };
}

/** Zoom con el que la foto entera cabe en el marco (con bordes si las proporciones difieren). */
export function wholeZoom(ar: number, frame: number) {
  const { w, h } = coverSize(ar, frame);
  return 1 / Math.max(w, h);
}

type Style = Record<string, string | number>;

/**
 * Estilo para una imagen de Next (`fill`) dentro de un marco de proporción `frame` (ancho/alto).
 * Sin encuadre no cambia nada (la imagen llena el marco). Con encuadre, la foto se coloca a su tamaño y posición exactos.
 */
export function fitStyle(f: Fit | null, frame: number): Style | undefined {
  if (!f || isDefaultFit(f)) return undefined;
  if (!f.ar) return { transform: `translate(${f.x * 100}%, ${f.y * 100}%) scale(${f.zoom})` };
  const { w, h } = coverSize(f.ar, frame);
  const c = constrainFit(f, frame);
  return {
    right: "auto", bottom: "auto", objectFit: "fill", maxWidth: "none",
    width: `${w * f.zoom * 100}%`, height: `${h * f.zoom * 100}%`,
    left: `${(0.5 + c.x) * 100}%`, top: `${(0.5 + c.y) * 100}%`,
    transform: "translate(-50%, -50%)",
  };
}
