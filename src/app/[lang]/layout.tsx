import type { Metadata } from "next";
import { lang } from "next/root-params";
import "../globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary, getDictionaryFor } from "@/i18n/dictionaries";
import { inter } from "@/lib/fonts";
import { getSiteSettings, resolveSocial } from "@/lib/settings";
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
  const [t, settings] = await Promise.all([getDictionary(), getSiteSettings()]);

  return (
    <html lang={locale} className={inter.variable}>
      <body>
        <a className="skip" href="#main">{t.nav.skip}</a>
        <Header locale={locale} labels={t.nav} />
        <main id="main">{children}</main>
        <Footer t={t.footer} social={resolveSocial(settings.social)} />
      </body>
    </html>
  );
}
