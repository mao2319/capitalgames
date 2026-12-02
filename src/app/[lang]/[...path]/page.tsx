import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ext } from "@/components/ext";
import { JsonLd } from "@/components/JsonLd";
import { Markdown } from "@/components/Markdown";
import { PAGE_UI } from "@/content/pages";
import { hasLocale, locales, type Locale } from "@/i18n/config";
import { mediaUrl } from "@/lib/media";
import { getPage, listPages, pathOf, type Page } from "@/lib/pages";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { getSiteSettings, plain } from "@/lib/settings";
import { SITE } from "@/lib/site";
import styles from "./page.module.css";

// Página completa en HTML estático: una ruta desconocida espera su resultado y responde 404 de verdad.
export const ensureStatic = "navigation";

type Props = PageProps<"/[lang]/[...path]">;

export async function generateStaticParams() {
  const all = await Promise.all(locales.map(async (lang) =>
    (await listPages(lang)).filter((p) => p.key !== "home").map((p) => ({ lang, path: p.key.split("/") }))));
  return all.flat();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, path } = await params;
  const page = hasLocale(lang) ? await getPage(lang, path.join("/")) : null;
  return page && page.key !== "home" ? pageMetadata(page, lang as Locale) : { robots: { index: false } };
}

const CHILDREN: Partial<Record<Page["kind"], Page["kind"]>> = { services: "service", products: "product", blog: "post" };

export default async function InnerPage({ params }: Props) {
  const { lang, path } = await params;
  if (!hasLocale(lang)) notFound();
  const [pages, raw] = await Promise.all([listPages(lang), getSiteSettings()]);
  const page = pages.find((p) => p.key === path.join("/"));
  if (!page || page.key === "home") notFound();

  const t = PAGE_UI[lang];
  const parent = pages.find((p) => p.key === page.key.split("/")[0] && p.key !== page.key);
  const children = pages.filter((p) => p.kind === CHILDREN[page.kind]);
  const related = parent ? pages.filter((p) => p.kind === page.kind && p.key !== page.key).slice(0, 4) : [];
  const product = page.product;
  const whatsapp = `https://wa.me/${plain(raw, "contact", "whatsapp", SITE.whatsapp)}?text=${encodeURIComponent(`${t.hello} ${page.name}`)}`;

  return (
    <article>
      <JsonLd data={jsonLd(page, pages, raw, lang)} />
      <header className={styles.head}>
        <div className={styles.wrap}>
          <nav aria-label={t.trail} className={styles.trail}>
            <Link href={`/${lang}`}>{t.home}</Link>
            {parent && <Link href={pathOf(lang, parent.key)}>{parent.name}</Link>}
          </nav>
          <h1>{page.name}</h1>
          {page.kind !== "legal" && page.description && <p className={styles.lead}>{page.description}</p>}
          {page.post?.date && (
            <time className={styles.date} dateTime={page.post.date}>
              {new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "America/Bogota" }).format(new Date(page.post.date))}
            </time>
          )}
          {(product || page.group) && (
            <div className={styles.cta}>
              {product?.url && <a className="btn btn-sun" href={product.url} {...ext(true)}>{t.open} {product.name}</a>}
              <a className={product?.url ? "btn btn-line" : "btn btn-sun"} href={whatsapp} {...ext(true)}>{t.contact}</a>
            </div>
          )}
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.wrap}>
          {product?.bannerDesktop && (
            <Image className={styles.shot} src={mediaUrl(product.bannerDesktop)} alt={product.name} width={1200} height={750} sizes="(max-width: 940px) 92vw, 860px" />
          )}
          <div className={styles.prose}>
            <Markdown source={page.body} />
            {page.group && page.group.items.length > 0 && (
              <>
                <h2>{t.included}</h2>
                <ul>{page.group.items.map((i) => <li key={i.slug}>{i.name[lang]}</li>)}</ul>
              </>
            )}
          </div>
          {children.length > 0 && <PageList pages={children} lang={lang} />}
          {related.length > 0 && (
            <aside className={styles.related}>
              <h2>{t.related}</h2>
              <PageList pages={related} lang={lang} />
            </aside>
          )}
        </div>
      </div>
    </article>
  );
}

function PageList({ pages, lang }: { pages: Page[]; lang: Locale }) {
  return (
    <ul className={styles.list}>
      {pages.map((p) => (
        <li key={p.key}>
          <Link href={pathOf(lang, p.key)}>{p.name}</Link>
          <p>{p.description}</p>
        </li>
      ))}
    </ul>
  );
}
