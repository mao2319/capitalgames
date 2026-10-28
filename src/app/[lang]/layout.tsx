import type { Metadata } from "next";
import { lang } from "next/root-params";
import "../globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary, getDictionaryFor } from "@/i18n/dictionaries";
import { inter } from "@/lib/fonts";
import { SECTION_ANCHORS, type SectionId } from "@/content/editable";
import { getClients } from "@/lib/clients";
import { featuredGame, getHomeData } from "@/lib/products";
import { getSiteSettings, layoutOf, loc, resolveSocial } from "@/lib/settings";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return locales.map((l) => ({ lang: l }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang: current } = await params;
  if (!hasLocale(current)) return {};
  const t = await getDictionaryFor(current);
  return {
    metadataBase: new URL(SITE.url),
    title: { default: t.meta.title, template: `%s | ${SITE.name}` },
    description: t.meta.description,
    alternates: {
      canonical: `/${current}`,
      languages: { es: "/es", en: "/en", "x-default": "/es" },
    },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: t.meta.title,
      description: t.meta.description,
      locale: current === "es" ? "es_CO" : "en_US",
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!locale || !hasLocale(locale)) return null;
  const [t, settings, { products }, clients] = await Promise.all([getDictionary(), getSiteSettings(), getHomeData(), getClients()]);

  // Menú: sigue el orden de las secciones de /admin y omite las ocultas (y el juego si no hay ninguno).
  const { order, hidden } = layoutOf(settings);
  const navLabel: Partial<Record<SectionId, string>> = {
    services: loc(settings, "nav", "services", locale, t.nav.services),
    platform: loc(settings, "nav", "products", locale, t.nav.products),
    game: loc(settings, "nav", "game", locale, t.nav.game),
    clients: loc(settings, "nav", "clients", locale, t.nav.clients),
    contact: loc(settings, "nav", "contact", locale, t.nav.contact),
  };
  const links = order
    .filter((id) => navLabel[id] && !hidden.has(id) && (id !== "game" || featuredGame(products)) && (id !== "clients" || clients.length > 0))
    .map((id) => ({ anchor: SECTION_ANCHORS[id], label: navLabel[id]! }));

  return (
    <html lang={locale} className={inter.variable}>
      <body>
        <a className="skip" href="#main">{t.nav.skip}</a>
        <Header locale={locale} labels={t.nav} links={links} />
        <main id="main">{children}</main>
        <Footer
          rights={loc(settings, "footer", "rights", locale, t.footer.rights)}
          location={loc(settings, "footer", "location", locale, t.footer.location)}
          social={resolveSocial(settings)}
          gameEnabled={settings.footer?.game_enabled !== false}
          game={{ ...t.footer.game, hint: loc(settings, "footer", "game_hint", locale, t.footer.game.hint) }}
        />
      </body>
    </html>
  );
}
