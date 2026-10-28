import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "./config";

import type es from "./dictionaries/es.json";

// El español define la forma; el inglés debe tener exactamente las mismas claves.
export type Dictionary = typeof es;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  es: () => import("./dictionaries/es.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
};

export const getLocale = async (): Promise<Locale> => {
  const locale = await lang();
  if (!locale || !hasLocale(locale)) notFound();
  return locale;
};

export const getDictionary = async (): Promise<Dictionary> =>
  dictionaries[await getLocale()]();

export const getDictionaryFor = (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();
