import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Hero } from "@/components/hero/Hero";
import { JsonLd } from "@/components/JsonLd";
import { RevealInit } from "@/components/RevealInit";
import { Clients, Contact, Game, Platform, Process, Services } from "@/components/sections/Sections";
import type { SectionId } from "@/content/editable";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getClients } from "@/lib/clients";
import { getPage, listPages } from "@/lib/pages";
import { getHomeData } from "@/lib/products";
import { getServiceGroups } from "@/lib/services";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { getSiteSettings, layoutOf } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMetadata((await getPage(locale, "home"))!, locale);
}

export default async function Home() {
  const [locale, t, { products, slots }, groups, raw, clients, pages] = await Promise.all([
    getLocale(), getDictionary(), getHomeData(), getServiceGroups(), getSiteSettings(), getClients(), getLocale().then((l) => listPages(l)),
  ]);
  const home = pages.find((p) => p.key === "home")!;
  const common = { locale, t, raw };

  // Las secciones salen en el orden y con la visibilidad que se definen en /admin > Orden de secciones.
  const sections: Record<SectionId, ReactNode> = {
    services: <Services key="services" {...common} groups={groups} />,
    process: <Process key="process" {...common} />,
    platform: <Platform key="platform" {...common} products={products} slots={slots} />,
    game: <Game key="game" {...common} products={products} />,
    clients: <Clients key="clients" {...common} clients={clients} />,
    contact: <Contact key="contact" {...common} />,
  };
  const { order, hidden } = layoutOf(raw);

  return (
    <>
      <JsonLd data={jsonLd(home, pages, raw, locale)} />
      <Hero locale={locale} t={t} raw={raw} products={products} slots={slots} />
      {order.filter((id) => !hidden.has(id)).map((id) => sections[id])}
      <RevealInit />
    </>
  );
}
