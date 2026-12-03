/**
 * Peajes de Colombia para Lets Go Map, a partir de datos abiertos (datos.gov.co):
 * - "Peajes" (INVÍAS, 68qj-5xux): ubicación y tarifa. Licencia CC BY-SA 4.0.
 * - "Tarifas de Peajes ANI" (7gj8-j6i3): tarifa vigente de las concesiones, que manda sobre la de INVÍAS.
 * Sin dependencias del servidor: la usa también scripts/letsgo-tolls.mjs para generar el contenido por defecto.
 */

export const TOLL_SOURCES = {
  invias: "https://www.datos.gov.co/resource/68qj-5xux.json?$limit=2000",
  ani: "https://www.datos.gov.co/resource/7gj8-j6i3.json?$limit=10000",
};

export type InviasRow = {
  nombre_peaje?: string; responsable?: string; point?: { coordinates?: number[] };
  categoria_i?: string; categoria_ii?: string; categoria_v?: string;
};
export type AniRow = { peaje?: string; idcategoriatarifa?: string; valor?: string; ultimofechacambiopeaje?: string };

/** p1/p2/p5: categorías I (autos), II (buses y camiones de 2 ejes) y V (tractomulas). 0 = sin dato. */
export type Toll = { n: string; lat: number; lng: number; p1: number; p2: number; p5: number; src: "ANI" | "INVIAS"; d: string };

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();

/** Nombre en INVÍAS → nombre en ANI cuando se escriben distinto. */
const ALIASES: Record<string, string> = {
  "CAIQUEROS": "CAIQUERO", "PAVAS TRINIDAD I": "PAVAS", "SAN BERNARDO TRINIDAD LL": "SAN BERNARDO", "SAN BERNARDO TRINIDAD II": "SAN BERNARDO",
  "PINTADA": "LA PINTADA", "VILLARICA": "VILLA RICA", "PASO DE LA TORRE": "PASO LA TORRE", "TUCUNICA": "TUCURINCA",
};

const price = (value?: string) => {
  const n = Math.round(Number(value ?? 0));
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? n : 0;
};

const titleCase = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\b(Ii|Iii|Iv)\b/g, (m) => m.toUpperCase()).replace(/ (De|Del|La|Las|Los|El|Y) /g, (m) => m.toLowerCase());

export function buildTolls(invias: InviasRow[], ani: AniRow[]): Toll[] {
  const rates = new Map<string, { date: string; values: Record<string, number> }>();
  for (const row of ani) {
    if (!row.peaje || !row.idcategoriatarifa) continue;
    const key = normalize(row.peaje);
    const entry = rates.get(key) ?? { date: (row.ultimofechacambiopeaje ?? "").slice(0, 10), values: {} };
    entry.values[row.idcategoriatarifa.trim()] = price(row.valor);
    rates.set(key, entry);
  }
  const repeated = new Map<string, number>();
  for (const row of invias) {
    const key = normalize(row.nombre_peaje ?? "");
    repeated.set(key, (repeated.get(key) ?? 0) + 1);
  }

  const tolls: Toll[] = [];
  for (const row of invias) {
    const name = row.nombre_peaje ?? "";
    const key = normalize(name);
    const [lng, lat] = row.point?.coordinates ?? [];
    if (!key || /NO OPERATIVO|SINIESTRAD/.test(key)) continue;
    if (typeof lat !== "number" || typeof lng !== "number" || lat < -5 || lat > 14 || lng < -82 || lng > -66) continue;
    // Nombre repetido en el país (San Pedro, Supía): la tarifa de ANI es la de la concesión, no la de INVÍAS.
    const ambiguous = (repeated.get(key) ?? 0) > 1 && /INV[IÍ]AS/i.test(row.responsable ?? "INVIAS");
    const rate = ambiguous ? undefined : rates.get(ALIASES[key] ?? key);
    const useAni = !!rate?.values.I;
    const toll: Toll = {
      n: titleCase(name), lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6,
      p1: useAni ? rate.values.I : price(row.categoria_i),
      p2: useAni ? rate.values.II ?? 0 : price(row.categoria_ii),
      p5: useAni ? rate.values.V ?? 0 : price(row.categoria_v),
      src: useAni ? "ANI" : "INVIAS", d: useAni ? rate.date : "",
    };
    if (toll.p1 > 0) tolls.push(toll);
  }
  return tolls.sort((a, b) => a.n.localeCompare(b.n, "es"));
}
