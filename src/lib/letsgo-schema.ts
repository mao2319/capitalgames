import { z } from "zod";
import animals from "@/content/letsgo/animals.json";
import audiobooks from "@/content/letsgo/audiobooks.json";
import films from "@/content/letsgo/films.json";
import genie from "@/content/letsgo/genie.json";
import hangman from "@/content/letsgo/hangman.json";
import ispy from "@/content/letsgo/ispy.json";
import jokes from "@/content/letsgo/jokes.json";
import tolls from "@/content/letsgo/tolls.json";
import picoyplaca from "@/content/letsgo/picoyplaca.json";
import millionaire from "@/content/letsgo/millionaire.json";
import trivia from "@/content/letsgo/trivia.json";

/**
 * Esquemas de la base de conocimiento de los juegos de "Lets Go MyCar" (app iOS).
 * Deben coincidir con lo que valida la app (MyTube/Core/Games/KnowledgeBase.swift): si un archivo no pasa
 * aquí, tampoco lo aceptaría el iPhone. Sin dependencias del servidor: se usa también en el editor del panel.
 */

const text = z.string().trim().min(1).max(300);
const pair = z.tuple([text, text]);
const names = z.array(z.string().trim().min(1).max(60)).min(1).max(12);

export const TRAITS = [
  "real", "female", "alive", "singer", "actor", "athlete", "soccer", "animated", "superpowers", "disney",
  "latam", "usa", "europe", "villain", "animal", "historical", "scientist", "politician", "videogame", "magic", "child", "mask",
] as const;

export const CATEGORIES = ["geography", "history", "science", "art", "sports", "entertainment"] as const;

const triviaSchema = z.object({
  version: z.number().int().positive(),
  questions: z.array(z.object({
    c: z.enum(CATEGORIES),
    es: text, en: text,
    oes: z.array(text).length(3), oen: z.array(text).length(3),
    a: z.number().int().min(0).max(2),
  })).min(1),
});

const millionaireSchema = z.object({
  version: z.number().int().positive(),
  questions: z.array(z.object({
    t: z.number().int().min(1).max(3),
    es: text, en: text,
    oes: z.array(text).length(4), oen: z.array(text).length(4),
    a: z.number().int().min(0).max(3),
  })).min(1),
});

const hangmanSchema = z.object({
  version: z.number().int().positive(),
  categories: z.array(z.object({
    es: text, en: text,
    wes: z.array(z.string().trim().min(2).max(30)).min(1),
    wen: z.array(z.string().trim().min(2).max(30)).min(1),
  })).min(1),
});

const genieSchema = z.object({
  version: z.number().int().positive(),
  characters: z.array(z.object({
    n: z.string().trim().min(1).max(60),
    y: z.array(z.enum(TRAITS)).min(1),
    m: z.array(z.enum(TRAITS)).optional(),
  })).min(1),
});

const animalsSchema = z.object({
  version: z.number().int().positive(),
  animals: z.array(z.object({
    e: z.string().min(1).max(16), nes: names, nen: names, h: pair, f: pair, s: pair, x: pair,
  })).min(1),
});

const filmsSchema = z.object({
  version: z.number().int().positive(),
  films: z.array(z.object({
    es: text, en: text, q: z.string().trim().min(3).max(120), e: z.string().min(1).max(16),
  })).min(1),
});

const ispySchema = z.object({
  version: z.number().int().positive(),
  things: z.array(z.object({
    e: z.string().min(1).max(16), es: names, en: names, c: pair, p: pair, u: pair,
  })).min(1),
});

const jokesSchema = z.object({
  version: z.number().int().positive(),
  jokes: z.array(z.object({ l: z.enum(["es", "en"]), s: text, p: text })).min(1),
});

const audiobooksSchema = z.object({
  version: z.number().int().positive(),
  books: z.array(z.object({
    l: z.enum(["es", "en"]),
    id: z.string().trim().min(3).max(120).regex(/^[A-Za-z0-9._-]+$/, "Identificador de archive.org no válido."),
    t: z.string().trim().min(1).max(120), a: z.string().trim().min(1).max(120), e: z.string().min(1).max(16),
  })).min(1),
});

const tollPrice = z.number().int().min(0).max(1_000_000);
const tollsSchema = z.object({
  version: z.number().int().positive(),
  tolls: z.array(z.object({
    n: z.string().trim().min(1).max(80),
    lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
    p1: tollPrice, p2: tollPrice, p5: tollPrice,
    src: z.enum(["ANI", "INVIAS", "MANUAL"]),
    d: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Fecha como 2026-01-16, o vacía."),
  })).min(1),
});

const digits = z.array(z.number().int().min(0).max(9)).max(10).optional();
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora como 06:00.");
const picoSchema = z.object({
  version: z.number().int().positive(),
  cities: z.array(z.object({
    n: z.string().trim().min(2).max(60),
    lat: z.number().min(-5).max(14), lng: z.number().min(-82).max(-66),
    r: z.number().min(1).max(80),
    start: hour, end: hour,
    mode: z.enum(["weekday", "parity"]),
    mon: digits, tue: digits, wed: digits, thu: digits, fri: digits, odd: digits, even: digits,
    veh: z.array(z.enum(["car", "moto"])).min(1),
    motoDigit: z.enum(["last", "first"]).optional(),
    src: z.string().trim().max(300).optional(),
  })).min(1),
});

export const GAMES = {
  trivia: {
    title: "Trivia en familia", items: "preguntas", schema: triviaSchema, defaults: trivia,
    count: (d: z.infer<typeof triviaSchema>) => d.questions.length,
    guide: "c: categoría (geography, history, science, art, sports, entertainment) · es/en: pregunta · oes/oen: 3 opciones · a: posición de la correcta (0-2). La app baraja las opciones.",
  },
  millionaire: {
    title: "Rumbo al billón", items: "preguntas", schema: millionaireSchema, defaults: millionaire,
    count: (d: z.infer<typeof millionaireSchema>) => d.questions.length,
    guide: "t: dificultad 1 (fácil), 2 (media) o 3 (difícil); cada partida usa 5 de cada nivel · 4 opciones · a: 0-3.",
  },
  hangman: {
    title: "Ahorcado", items: "categorías", schema: hangmanSchema, defaults: hangman,
    count: (d: z.infer<typeof hangmanSchema>) => d.categories.length,
    guide: "es/en: nombre de la categoría · wes/wen: palabras en español e inglés (se suman países y animales automáticamente).",
  },
  genie: {
    title: "Genio adivino", items: "personajes", schema: genieSchema, defaults: genie,
    count: (d: z.infer<typeof genieSchema>) => d.characters.length,
    guide: `n: nombre · y: rasgos que se cumplen · m: rasgos dudosos. Rasgos: ${TRAITS.join(", ")}.`,
  },
  animals: {
    title: "Detective de animales", items: "animales", schema: animalsSchema, defaults: animals,
    count: (d: z.infer<typeof animalsSchema>) => d.animals.length,
    guide: "e: emoji · nes/nen: nombres aceptados · h: dónde vive · f: qué come · s: sonido · x: dato curioso. Cada pista va como [español, inglés].",
  },
  films: {
    title: "Adivina la película", items: "películas", schema: filmsSchema, defaults: films,
    count: (d: z.infer<typeof filmsSchema>) => d.films.length,
    guide: "es/en: título · q: búsqueda en Apple Music para el avance de la banda sonora (canción + artista) · e: emoji.",
  },
  ispy: {
    title: "Veo veo", items: "cosas", schema: ispySchema, defaults: ispy,
    count: (d: z.infer<typeof ispySchema>) => d.things.length,
    guide: "e: emoji · es/en: nombres aceptados · c: color · p: dónde está · u: para qué sirve. Cada pista va como [español, inglés].",
  },
  jokes: {
    title: "Chistes", items: "chistes", schema: jokesSchema, defaults: jokes,
    count: (d: z.infer<typeof jokesSchema>) => d.jokes.length,
    guide: "l: idioma (es o en) · s: planteamiento del chiste · p: remate. Aptos para toda la familia.",
  },
  audiobooks: {
    title: "Audiolibros", items: "libros", schema: audiobooksSchema, defaults: audiobooks,
    count: (d: z.infer<typeof audiobooksSchema>) => d.books.length,
    guide: "l: idioma (es o en) · id: identificador del libro en archive.org (colección LibriVox, dominio público; es la última parte de archive.org/details/…) · t: título · a: autor · e: emoji.",
  },
  tolls: {
    title: "Peajes (Lets Go Map)", items: "peajes", schema: tollsSchema, defaults: tolls,
    count: (d: z.infer<typeof tollsSchema>) => d.tolls.length,
    guide: "n: nombre · lat/lng: ubicación · p1: tarifa categoría I (autos) · p2: categoría II (buses y camiones de 2 ejes) · p5: categoría V (tractomulas) · 0 = sin dato · src: ANI, INVIAS o MANUAL · d: fecha de la tarifa.",
  },
  picoyplaca: {
    title: "Pico y placa", items: "ciudades", schema: picoSchema, defaults: picoyplaca,
    count: (d: z.infer<typeof picoSchema>) => d.cities.length,
    guide: "Una ciudad por elemento. Por días de la semana (lunes a viernes, dígitos restringidos) o por días pares e impares del mes. Lunes a viernes, sin festivos de Colombia (la app los calcula). veh: car (particulares) y moto. La app recuerda la restricción al iniciar el viaje solo si aplica a la placa del conductor.",
  },
} as const;

export type GameName = keyof typeof GAMES;
export const GAME_NAMES = Object.keys(GAMES) as GameName[];

export const isGameName = (v: unknown): v is GameName => typeof v === "string" && v in GAMES;

/** Valida un archivo; devuelve los datos limpios y el número de elementos, o el primer error legible. */
export function validateGame(name: GameName, data: unknown):
  | { ok: true; data: Record<string, unknown>; count: number }
  | { ok: false; message: string } {
  const game = GAMES[name];
  const parsed = game.schema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue.path.length ? ` (en ${issue.path.join(" › ")})` : "";
    return { ok: false, message: `${issue.message}${where}` };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const count = (game.count as (d: any) => number)(parsed.data);
  return { ok: true, data: parsed.data as Record<string, unknown>, count };
}
