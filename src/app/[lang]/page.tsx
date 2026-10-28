import { Hero } from "@/components/hero/Hero";
import { RevealInit } from "@/components/RevealInit";
import { Contact, Game, Platform, Process, Services } from "@/components/sections/Sections";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getHomeData } from "@/lib/products";
import { getServiceGroups } from "@/lib/services";
import { getSiteSettings, pick, resolveButton, resolveSocial } from "@/lib/settings";
import { whatsappUrl } from "@/lib/site";

export default async function Home() {
  const [locale, t, { products, slots }, groups, settings] = await Promise.all([
    getLocale(), getDictionary(), getHomeData(), getServiceGroups(), getSiteSettings(),
  ]);

  // Botones de contacto: texto y enlace de /admin/contacto; por defecto, WhatsApp.
  const defaults = { label: t.cta.whatsapp, href: whatsappUrl() };
  const heroCta = resolveButton(settings.cta.hero_whatsapp, locale, defaults);
  const contactCta = resolveButton(settings.cta.contact, locale, defaults);
  const contactTitle = pick(settings.cta.contact?.title_es, settings.cta.contact?.title_en, locale, t.contact.title);

  return (
    <>
      <Hero locale={locale} t={t} products={products} slots={slots} cta={heroCta} />
      <Services locale={locale} t={t} groups={groups} section={settings.services_section} />
      <Platform locale={locale} t={t} products={products} slots={slots} />
      <Game t={t} products={products} />
      <Process t={t} />
      <Contact t={t} cta={contactCta} title={contactTitle} social={resolveSocial(settings.social)} />
      <RevealInit />
    </>
  );
}
