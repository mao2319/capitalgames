import { Hero } from "@/components/hero/Hero";
import { RevealInit } from "@/components/RevealInit";
import { Contact, Game, Platform, Process, Services } from "@/components/sections/Sections";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getProducts } from "@/lib/products";

export default async function Home() {
  const [locale, t, products] = await Promise.all([getLocale(), getDictionary(), getProducts()]);
  const patria = products.find((p) => p.id === "patria")!;

  return (
    <>
      <Hero locale={locale} t={t} products={products} />
      <Services t={t} />
      <Platform locale={locale} t={t} products={products} />
      <Game t={t} product={patria} />
      <Process t={t} />
      <Contact t={t} />
      <RevealInit />
    </>
  );
}
