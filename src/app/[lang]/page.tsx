import type { ReactNode } from "react";
import { Hero } from "@/components/hero/Hero";
import { RevealInit } from "@/components/RevealInit";
import { Clients, Contact, Game, Platform, Process, Services } from "@/components/sections/Sections";
import type { SectionId } from "@/content/editable";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getClients } from "@/lib/clients";
import { getHomeData } from "@/lib/products";
import { getServiceGroups } from "@/lib/services";
import { getSiteSettings, layoutOf } from "@/lib/settings";

export default async function Home() {
  const [locale, t, { products, slots }, groups, raw, clients] = await Promise.all([
    getLocale(), getDictionary(), getHomeData(), getServiceGroups(), getSiteSettings(), getClients(),
  ]);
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
      <Hero locale={locale} t={t} raw={raw} products={products} slots={slots} />
      {order.filter((id) => !hidden.has(id)).map((id) => sections[id])}
      <RevealInit />
    </>
  );
}
