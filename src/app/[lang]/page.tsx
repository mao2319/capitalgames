import { Hero } from "@/components/hero/Hero";
import { RevealInit } from "@/components/RevealInit";
import { Contact, Game, Platform, Process, Services } from "@/components/sections/Sections";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

export default async function Home() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);

  return (
    <>
      <Hero locale={locale} t={t} />
      <Services t={t} />
      <Platform locale={locale} t={t} />
      <Game t={t} />
      <Process t={t} />
      <Contact t={t} />
      <RevealInit />
    </>
  );
}
