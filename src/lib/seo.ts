import type { Metadata } from "next";
import { PAGE_UI } from "@/content/pages";
import { locales, type Locale } from "@/i18n/config";
import { faqItems } from "@/lib/markdown";
import { mediaUrl } from "@/lib/media";
import { isGame, pathOf, type Page } from "@/lib/pages";
import { loc, plain, socialsOf, type Raw } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const abs = (path: string) => `${SITE.url.replace(/\/$/, "")}${path}`;
const ogUrl = (locale: Locale, key: string) => `/api/og/${locale}${key === "home" ? "" : `/${key}`}`;
export const mdPath = (locale: Locale, key: string) => `/${locale}/${key === "home" ? "index" : key}.md`;

export function pageMetadata(page: Page, locale: Locale): Metadata {
  const url = pathOf(locale, page.key);
  const image = { url: ogUrl(locale, page.key), width: 1200, height: 630, alt: page.name };
  return {
    // El nombre del sitio se añade con la plantilla del layout; el inicio ya lo trae en su título.
    title: page.kind === "home" ? { absolute: page.title } : page.title,
    description: page.description,
    alternates: {
      canonical: url,
      languages: { ...Object.fromEntries(locales.map((l) => [l, pathOf(l, page.key)])), "x-default": pathOf("es", page.key) },
      types: { "text/markdown": mdPath(locale, page.key) },
    },
    robots: page.noindex ? { index: false, follow: true } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: {
      type: page.kind === "post" ? "article" : "website",
      siteName: SITE.name, title: page.title, description: page.description, url, images: [image],
      locale: locale === "es" ? "es_CO" : "en_US", alternateLocale: locale === "es" ? "en_US" : "es_CO",
      ...(page.post?.date ? { publishedTime: page.post.date, modifiedTime: page.post.updated } : {}),
    },
    twitter: { card: "summary_large_image", title: page.title, description: page.description, images: [image] },
  };
}

// ---------------------------------------------------------------- datos estructurados (schema.org)
const ORG = { "@id": abs("/#organization") };

/** La empresa. Los datos legales solo se publican si existen en /admin > Textos y botones > Empresa. */
function organization(raw: Raw, locale: Locale, description: string) {
  const extra = plain(raw, "company", "same_as").split(/\s+/).filter((u) => /^https?:\/\//i.test(u));
  const telephone = `+${plain(raw, "contact", "whatsapp", SITE.whatsapp)}`;
  const email = plain(raw, "contact", "email", SITE.email);
  return {
    "@type": "Organization", ...ORG, name: SITE.name, url: abs("/"), email, telephone,
    description: loc(raw, "company", "definition", locale, description),
    logo: { "@type": "ImageObject", url: abs("/icon-512.png"), width: 512, height: 512 },
    legalName: plain(raw, "company", "legal_name") || undefined,
    foundingDate: plain(raw, "company", "founded") || undefined,
    address: {
      "@type": "PostalAddress", addressLocality: "Bogotá", addressRegion: "Bogotá D.C.", addressCountry: "CO",
      streetAddress: plain(raw, "company", "street") || undefined,
    },
    contactPoint: { "@type": "ContactPoint", contactType: "sales", telephone, email, availableLanguage: ["es", "en"] },
    sameAs: [...new Set([...socialsOf(raw).map((s) => s.url), ...extra])],
  };
}

export function jsonLd(page: Page, pages: Page[], raw: Raw, locale: Locale) {
  const url = abs(pathOf(locale, page.key));
  const home = pages.find((p) => p.key === "home")!;
  const graph: object[] = [
    organization(raw, locale, home.description),
    { "@type": "WebSite", "@id": abs("/#website"), name: SITE.name, url: abs("/"), inLanguage: ["es", "en"], publisher: ORG },
  ];
  const list = (kind: Page["kind"]) => ({
    "@type": "ItemList",
    itemListElement: pages.filter((p) => p.kind === kind).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(pathOf(locale, p.key)) })),
  });

  if (page.kind === "home") {
    graph.push(
      { "@type": "WebPage", "@id": url, url, name: page.title, description: page.description, inLanguage: locale, isPartOf: { "@id": abs("/#website") }, about: ORG },
      list("product"), list("service"),
    );
    return { "@context": "https://schema.org", "@graph": graph };
  }

  const trail: { name: string; key: string }[] = [{ name: PAGE_UI[locale].home, key: "home" }];
  const parent = pages.find((p) => p.key === page.key.split("/")[0]);
  if (parent && parent.key !== page.key) trail.push(parent);
  trail.push(page);
  graph.push({ "@type": "BreadcrumbList", itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: abs(pathOf(locale, t.key)) })) });

  switch (page.kind) {
    case "service":
      graph.push({
        "@type": "Service", name: page.name, description: page.description, url, provider: ORG, serviceType: page.name,
        areaServed: { "@type": "Country", name: "Colombia" },
        hasOfferCatalog: page.group?.items.length
          ? { "@type": "OfferCatalog", name: page.name, itemListElement: page.group.items.map((i) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: i.name[locale] } })) }
          : undefined,
      });
      break;
    case "product": {
      const p = page.product!;
      graph.push({
        "@type": isGame(p) ? "VideoGame" : "SoftwareApplication", name: p.name, description: page.description,
        url: p.url ?? url, mainEntityOfPage: url,
        image: p.bannerDesktop ? mediaUrl(p.bannerDesktop) : undefined,
        operatingSystem: "Web", applicationCategory: isGame(p) ? "GameApplication" : "BusinessApplication",
        author: ORG, publisher: ORG,
        ...(isGame(p) ? { gamePlatform: "Web browser" } : {}),
      });
      break;
    }
    case "faq":
      graph.push({
        "@type": "FAQPage", url, inLanguage: locale,
        mainEntity: faqItems(page.body).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      });
      break;
    case "post":
      graph.push({
        "@type": "BlogPosting", headline: page.name, description: page.description, url, inLanguage: locale,
        datePublished: page.post?.date ?? undefined, dateModified: page.post?.updated, author: ORG, publisher: ORG,
        image: abs(ogUrl(locale, page.key)), keywords: page.post?.tags.join(", ") || undefined,
      });
      break;
    case "about":
      graph.push({ "@type": "AboutPage", url, name: page.title, about: ORG, inLanguage: locale });
      break;
    case "services": graph.push(list("service")); break;
    case "products": graph.push(list("product")); break;
    case "blog": graph.push(list("post")); break;
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
