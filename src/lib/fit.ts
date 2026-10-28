/**
 * Encuadre de una foto dentro de su marco: zoom y desplazamiento. Se guarda en la base de datos y se aplica con CSS,
 * así que la foto original no se modifica y el encuadre se puede corregir cuando se quiera.
 * x e y son fracciones del tamaño del marco, por lo que el mismo valor se ve igual en la vista previa del panel y en el sitio.
 */
export type Fit = { zoom: number; x: number; y: number };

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
  return normalizeFit({ zoom: v.zoom, x: v.x, y: v.y });
}

export function normalizeFit(f: Fit): Fit {
  return { zoom: round(clamp(f.zoom, ZOOM_MIN, ZOOM_MAX)), x: round(clamp(f.x, -1, 1)), y: round(clamp(f.y, -1, 1)) };
}

export const isDefaultFit = (f: Fit | null) =>
  !f || (Math.abs(f.zoom - 1) < 0.001 && Math.abs(f.x) < 0.001 && Math.abs(f.y) < 0.001);

/** Estilo para una imagen que llena su marco (object-fit: cover). Sin encuadre, no cambia nada. */
export function fitStyle(f: Fit | null): { transform: string } | undefined {
  return isDefaultFit(f) ? undefined : { transform: `translate(${f!.x * 100}%, ${f!.y * 100}%) scale(${f!.zoom})` };
}
