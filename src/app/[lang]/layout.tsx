import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import "../globals.css";
import { Footer } from "@/components/Footer";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { GoogleTagsBody, GoogleTagsHead } from "@/components/GoogleTags";
import { Header } from "@/components/Header";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary, getDictionaryFor } from "@/i18n/dictionaries";
import { inter } from "@/lib/fonts";
import { PAGE_UI } from "@/content/pages";
import { SECTION_ANCHORS, type SectionId } from "@/content/editable";
import { getClients } from "@/lib/clients";
import { listPages, pathOf } from "@/lib/pages";
import { featuredGame, getHomeData } from "@/lib/products";
import { getSiteSettings, layoutOf, loc, socialsOf } from "@/lib/settings";
import { trackingOf } from "@/lib/tracking";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return locales.map((l) => ({ lang: l }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang: current } = await params;
  if (!hasLocale(current)) return {};
  const [t, settings] = await Promise.all([getDictionaryFor(current), getSiteSettings()]);
  const { google, bing } = trackingOf(settings);
  return {
    metadataBase: new URL(SITE.url),
    title: { default: t.meta.title, template: `%s | ${SITE.name}` },
    description: t.meta.description,
    verification: {
      google,
      other: bing ? { "msvalidate.01": bing } : undefined,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  // Un "idioma" que no existe (/cualquier-archivo.txt) es un 404, no una página vacía.
  if (!locale || !hasLocale(locale)) notFound();
  const [t, settings, { products }, clients, pages] = await Promise.all([getDictionary(), getSiteSettings(), getHomeData(), getClients(), listPages(locale)]);

  const { gtm, ga } = trackingOf(settings);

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
      <head><GoogleTagsHead gtm={gtm} ga={ga} /></head>
      <body>
        <GoogleTagsBody gtm={gtm} />
        <a className="skip" href="#main">{t.nav.skip}</a>
        <Header locale={locale} labels={t.nav} links={links} />
        <main id="main">{children}</main>
        <Footer
          pages={{
            label: PAGE_UI[locale].pages,
            links: pages.filter((p) => p.kind !== "home" && !p.key.includes("/")).map((p) => ({ href: pathOf(locale, p.key), name: p.name })),
          }}
          rights={loc(settings, "footer", "rights", locale, t.footer.rights)}
          location={loc(settings, "footer", "location", locale, t.footer.location)}
          social={socialsOf(settings)}
          gameEnabled={settings.footer?.game_enabled !== false}
          game={{ ...t.footer.game, hint: loc(settings, "footer", "game_hint", locale, t.footer.game.hint) }}
        />
        {process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === "1" && <SiteAnalytics />}
      </body>
    </html>
  );
}
