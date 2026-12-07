import { CATEGORIES, TRAITS, type GameName } from "@/lib/letsgo-schema";

/**
 * Cómo se dibuja el formulario de cada juego de Lets Go MyCar en /admin/letsgo/<juego>.
 * Cada juego es una lista de elementos (preguntas, personajes, animales…) con sus campos.
 */
export type FieldSpec =
  | { kind: "text"; key: string; label: string; max?: number; wide?: boolean; placeholder?: string }
  | { kind: "select"; key: string; label: string; options: { value: string | number; label: string }[]; numeric?: boolean }
  | { kind: "list"; key: string; label: string; hint: string }
  | { kind: "number"; key: string; label: string; step?: string }
  | { kind: "digits"; key: string; label: string }
  | { kind: "pair"; key: string; label: string }
  | { kind: "options"; keyEs: string; keyEn: string; answerKey: string; count: number }
  | { kind: "traits"; key: string; label: string; optional?: boolean };

export type Item = Record<string, unknown>;

export const GAME_EMOJI: Record<GameName, string> = {
  trivia: "🎡", millionaire: "💰", hangman: "🪢", genie: "🔮", animals: "🐾", films: "🎬", ispy: "👀", jokes: "😂", audiobooks: "🎧", tolls: "🛣️", picoyplaca: "🚦",
};

export type GameForm = {
  listKey: string;
  /** Nombre del elemento en singular ("pregunta", "personaje"…). */
  noun: string;
  /** Resumen de una línea en la lista. */
  summary: (item: Item) => string;
  fields: FieldSpec[];
  blank: () => Item;
};

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  geography: "Geografía", history: "Historia", science: "Ciencia", art: "Arte", sports: "Deportes", entertainment: "Entretenimiento",
};

export const TRAIT_LABELS: Record<(typeof TRAITS)[number], string> = {
  real: "Persona real", female: "Mujer", alive: "Vive hoy", singer: "Cantante o músico", actor: "Actor o actriz",
  athlete: "Deportista", soccer: "Fútbol", animated: "Animado", superpowers: "Superpoderes", disney: "Disney o Pixar",
  latam: "América Latina", usa: "Estados Unidos", europe: "Europa", villain: "Villano", animal: "Animal",
  historical: "Hace más de 100 años", scientist: "Científico o inventor", politician: "Gobernante o político",
  videogame: "Videojuego", magic: "Usa magia", child: "Niño o niña", mask: "Máscara o traje",
};

const LANGUAGES = [{ value: "es", label: "Español" }, { value: "en", label: "Inglés" }];

const str = (v: unknown) => (typeof v === "string" ? v : "");
const first = (v: unknown) => (Array.isArray(v) && typeof v[0] === "string" ? v[0] : "");

const lang = (key: string, label: string, max = 300): FieldSpec[] => [
  { kind: "text", key, label: `${label} (español)`, max, wide: true },
  { kind: "text", key: key === "es" ? "en" : key.replace(/es$/, "en"), label: `${label} (inglés)`, max, wide: true },
];

export const GAME_FORMS: Record<GameName, GameForm> = {
  trivia: {
    listKey: "questions",
    noun: "pregunta",
    summary: (i) => `${CATEGORY_LABELS[i.c as keyof typeof CATEGORY_LABELS] ?? "?"} · ${str(i.es)}`,
    fields: [
      { kind: "select", key: "c", label: "Categoría de la ruleta", options: CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })) },
      ...lang("es", "Pregunta"),
      { kind: "options", keyEs: "oes", keyEn: "oen", answerKey: "a", count: 3 },
    ],
    blank: () => ({ c: "geography", es: "", en: "", oes: ["", "", ""], oen: ["", "", ""], a: 0 }),
  },
  millionaire: {
    listKey: "questions",
    noun: "pregunta",
    summary: (i) => `Nivel ${i.t} · ${str(i.es)}`,
    fields: [
      { kind: "select", key: "t", label: "Dificultad", numeric: true, options: [
        { value: 1, label: "1 · Fácil (preguntas 1 a 5)" }, { value: 2, label: "2 · Media (6 a 10)" }, { value: 3, label: "3 · Difícil (11 a 15)" },
      ] },
      ...lang("es", "Pregunta"),
      { kind: "options", keyEs: "oes", keyEn: "oen", answerKey: "a", count: 4 },
    ],
    blank: () => ({ t: 1, es: "", en: "", oes: ["", "", "", ""], oen: ["", "", "", ""], a: 0 }),
  },
  hangman: {
    listKey: "categories",
    noun: "categoría",
    summary: (i) => `${str(i.es)} · ${Array.isArray(i.wes) ? i.wes.length : 0} palabras`,
    fields: [
      { kind: "text", key: "es", label: "Categoría (español)", max: 60 },
      { kind: "text", key: "en", label: "Categoría (inglés)", max: 60 },
      { kind: "list", key: "wes", label: "Palabras en español", hint: "Separadas por comas. Pueden llevar tildes y ñ." },
      { kind: "list", key: "wen", label: "Palabras en inglés", hint: "Separadas por comas." },
    ],
    blank: () => ({ es: "", en: "", wes: [], wen: [] }),
  },
  genie: {
    listKey: "characters",
    noun: "personaje",
    summary: (i) => str(i.n),
    fields: [
      { kind: "text", key: "n", label: "Nombre del personaje", max: 60, wide: true },
      { kind: "traits", key: "y", label: "Rasgos que SÍ tiene" },
      { kind: "traits", key: "m", label: "Rasgos dudosos (probablemente)", optional: true },
    ],
    blank: () => ({ n: "", y: [], m: [] }),
  },
  animals: {
    listKey: "animals",
    noun: "animal",
    summary: (i) => `${str(i.e)} ${first(i.nes)}`,
    fields: [
      { kind: "text", key: "e", label: "Emoji", max: 16, placeholder: "🐯" },
      { kind: "list", key: "nes", label: "Nombres aceptados en español", hint: "El primero es el que dice el asistente. Separa sinónimos con comas." },
      { kind: "list", key: "nen", label: "Nombres aceptados en inglés", hint: "Separados por comas." },
      { kind: "pair", key: "h", label: "Pista 1 · Dónde vive" },
      { kind: "pair", key: "f", label: "Pista 2 · Qué come" },
      { kind: "pair", key: "s", label: "Pista 3 · Qué sonido hace" },
      { kind: "pair", key: "x", label: "Pista 4 · Dato curioso" },
    ],
    blank: () => ({ e: "", nes: [], nen: [], h: ["", ""], f: ["", ""], s: ["", ""], x: ["", ""] }),
  },
  films: {
    listKey: "films",
    noun: "película",
    summary: (i) => `${str(i.e)} ${str(i.es)}`,
    fields: [
      { kind: "text", key: "es", label: "Título (español)", max: 120 },
      { kind: "text", key: "en", label: "Título (inglés)", max: 120 },
      { kind: "text", key: "q", label: "Búsqueda en Apple Music (canción + artista de la banda sonora)", max: 120, wide: true, placeholder: "Back to the Future Alan Silvestri" },
      { kind: "text", key: "e", label: "Emoji", max: 16, placeholder: "🎬" },
    ],
    blank: () => ({ es: "", en: "", q: "", e: "🎬" }),
  },
  ispy: {
    listKey: "things",
    noun: "cosa",
    summary: (i) => `${str(i.e)} ${first(i.es)}`,
    fields: [
      { kind: "text", key: "e", label: "Emoji", max: 16, placeholder: "🚦" },
      { kind: "list", key: "es", label: "Nombres aceptados en español", hint: "El primero define la letra inicial. Separa sinónimos con comas." },
      { kind: "list", key: "en", label: "Nombres aceptados en inglés", hint: "Separados por comas." },
      { kind: "pair", key: "c", label: "Pista · Color" },
      { kind: "pair", key: "p", label: "Pista · Dónde está" },
      { kind: "pair", key: "u", label: "Pista · Para qué sirve" },
    ],
    blank: () => ({ e: "", es: [], en: [], c: ["", ""], p: ["", ""], u: ["", ""] }),
  },
  jokes: {
    listKey: "jokes",
    noun: "chiste",
    summary: (i) => `${i.l === "en" ? "EN" : "ES"} · ${str(i.s)}`,
    fields: [
      { kind: "select", key: "l", label: "Idioma", options: LANGUAGES },
      { kind: "text", key: "s", label: "Planteamiento (lo que dice primero)", max: 300, wide: true, placeholder: "¿Qué hace una abeja en el gimnasio?" },
      { kind: "text", key: "p", label: "Remate", max: 300, wide: true, placeholder: "¡Zum-ba!" },
    ],
    blank: () => ({ l: "es", s: "", p: "" }),
  },
  audiobooks: {
    listKey: "books",
    noun: "libro",
    summary: (i) => `${str(i.e)} ${str(i.t)} · ${str(i.a)}`,
    fields: [
      { kind: "select", key: "l", label: "Idioma", options: LANGUAGES },
      { kind: "text", key: "t", label: "Título", max: 120 },
      { kind: "text", key: "a", label: "Autor", max: 120 },
      { kind: "text", key: "e", label: "Emoji", max: 16, placeholder: "📖" },
      { kind: "text", key: "id", label: "Identificador en archive.org (LibriVox): lo que va después de archive.org/details/", max: 120, wide: true, placeholder: "isladeltesoro_1509_librivox" },
    ],
    blank: () => ({ l: "es", id: "", t: "", a: "", e: "📖" }),
  },
  tolls: {
    listKey: "tolls",
    noun: "peaje",
    summary: (i) => `${str(i.n)} · $${Number(i.p1 ?? 0).toLocaleString("es-CO")}`,
    fields: [
      { kind: "text", key: "n", label: "Nombre", max: 80 },
      { kind: "select", key: "src", label: "Fuente de la tarifa", options: [{ value: "ANI", label: "ANI" }, { value: "INVIAS", label: "INVÍAS" }, { value: "MANUAL", label: "Manual" }] },
      { kind: "number", key: "p1", label: "Categoría I · autos y camionetas (COP)" },
      { kind: "number", key: "p2", label: "Categoría II · buses y camiones de 2 ejes (COP, 0 = sin dato)" },
      { kind: "number", key: "p5", label: "Categoría V · tractomulas (COP, 0 = sin dato)" },
      { kind: "text", key: "d", label: "Fecha de la tarifa", max: 10, placeholder: "2026-01-16" },
      { kind: "number", key: "lat", label: "Latitud", step: "any" },
      { kind: "number", key: "lng", label: "Longitud", step: "any" },
    ],
    blank: () => ({ n: "", lat: 4.6, lng: -74.1, p1: 0, p2: 0, p5: 0, src: "MANUAL", d: "" }),
  },
  picoyplaca: {
    listKey: "cities",
    noun: "ciudad",
    summary: (i) => `${str(i.n)} · ${i.mode === "parity" ? "pares e impares" : "por día"} · ${str(i.start)}–${str(i.end)}`,
    fields: [
      { kind: "text", key: "n", label: "Ciudad", max: 60 },
      { kind: "number", key: "r", label: "Radio de la ciudad (km)", step: "any" },
      { kind: "number", key: "lat", label: "Latitud del centro", step: "any" },
      { kind: "number", key: "lng", label: "Longitud del centro", step: "any" },
      { kind: "text", key: "start", label: "Desde (hora)", max: 5, placeholder: "06:00" },
      { kind: "text", key: "end", label: "Hasta (hora)", max: 5, placeholder: "21:00" },
      { kind: "select", key: "mode", label: "Tipo de regla", options: [{ value: "weekday", label: "Dígitos por día de la semana" }, { value: "parity", label: "Días impares y pares del mes" }] },
      { kind: "digits", key: "mon", label: "Lunes: dígitos que NO circulan" },
      { kind: "digits", key: "tue", label: "Martes" },
      { kind: "digits", key: "wed", label: "Miércoles" },
      { kind: "digits", key: "thu", label: "Jueves" },
      { kind: "digits", key: "fri", label: "Viernes" },
      { kind: "digits", key: "odd", label: "Días impares: dígitos que NO circulan" },
      { kind: "digits", key: "even", label: "Días pares: dígitos que NO circulan" },
      { kind: "list", key: "veh", label: "Vehículos (car, moto)", hint: "car = carros particulares · moto = motos. Separados por comas." },
      { kind: "select", key: "motoDigit", label: "Dígito de las motos", options: [{ value: "last", label: "Último número de la placa" }, { value: "first", label: "Primer número de la placa" }] },
      { kind: "text", key: "src", label: "Fuente o nota (decreto, fecha)", max: 300, wide: true },
    ],
    blank: () => ({ n: "", lat: 4.6, lng: -74.1, r: 20, start: "06:00", end: "20:00", mode: "weekday", mon: [], tue: [], wed: [], thu: [], fri: [], veh: ["car"], motoDigit: "last", src: "" }),
  },
};
