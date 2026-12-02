import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ext } from "@/components/ext";
import { PAD_BUTTONS, SERVICE_COLORS, STEP_COLORS, type HomeProduct, type PadSlots } from "@/content/catalog";
import { PAGE_UI } from "@/content/pages";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { HomeClient } from "@/lib/clients";
import { mediaUrl } from "@/lib/media";
import { featuredGame, groupPlatform } from "@/lib/products";
import type { ServiceGroup } from "@/lib/services";
import { button, loc, plain, socialsOf, stepsOf, type Raw } from "@/lib/settings";
import { SITE, whatsappUrl } from "@/lib/site";
import styles from "./sections.module.css";

// Los títulos, textos y botones de cada sección se editan en /admin (Textos y botones).
// El diccionario (src/i18n/dictionaries) solo aporta el texto por defecto si falta el valor guardado.

type Props = { locale: Locale; t: Dictionary; raw: Raw };
type CSSVars = CSSProperties & { "--c"?: string };
const color = (c: string): CSSVars => ({ "--c": c });

export function Services({ locale, t, raw, groups }: Props & { groups: ServiceGroup[] | null }) {
  const title = loc(raw, "services_section", "title", locale, t.services.title);
  const lead = loc(raw, "services_section", "lead", locale, t.services.lead);
  // Grupos y servicios de /admin > Lo que construimos; si la base no responde, el texto por defecto.
  const list = groups
    ? groups.map((g) => ({ key: g.slug, slug: g.slug, title: g.name[locale], text: g.text[locale], items: g.items.map((i) => ({ key: i.slug, name: i.name[locale] })) }))
    : t.services.groups.map((g) => ({ key: g.title, slug: null, title: g.title, text: g.text, items: g.items.map((n) => ({ key: n, name: n })) }));

  return (
    <section className={styles.services} id="servicios" aria-labelledby="servicios-t">
      <div className={styles.servicesWrap}>
        <div className="rv">
          <h2 id="servicios-t">{title}</h2>
          <p className={styles.lead}>{lead}</p>
        </div>
        <div>
          {list.map((g, i) => (
            <div key={g.key} className={`${styles.group} rv`} style={color(SERVICE_COLORS[i % SERVICE_COLORS.length])}>
              <h3>{g.slug ? <Link href={`/${locale}/servicios/${g.slug}`} className={styles.groupLink}>{g.title}</Link> : g.title}</h3>
              {g.text && <p>{g.text}</p>}
              <ul>
                {g.items.map((item) => (
                  <li key={item.key}><i aria-hidden="true" />{item.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Platform({ locale, t, raw, products, slots }: Props & { products: readonly HomeProduct[]; slots: PadSlots }) {
  const groups = groupPlatform(products);
  if (!groups.length) return null;

  // La insignia de cada producto es la letra de su botón en el control del inicio; sin botón, su inicial.
  const badge = (p: HomeProduct) => {
    const key = PAD_BUTTONS.find((k) => slots[k] === products.indexOf(p));
    return key ? (key === "START" ? "▶" : key) : p.name.charAt(0).toUpperCase();
  };

  return (
    <section className={styles.platform} id="productos" aria-labelledby="plataforma-t">
      <div className={styles.platformWrap}>
        <h2 id="plataforma-t" className="rv">{loc(raw, "platform", "title", locale, t.platform.title)}</h2>
        <p className={`${styles.platformLead} rv`}>{loc(raw, "platform", "lead", locale, t.platform.lead)}</p>
        <div className={styles.cats}>
          {groups.map(({ category, items }) => (
            <div key={category.slug} className={`${styles.catRow} rv`}>
              <h3>{category.name[locale]}</h3>
              <div>
                {items.map((p) => (
                  <div key={p.slug} className={styles.prodRow}>
                  <a
                    className={styles.prod}
                    style={color(p.color)}
                    // Enlace editable en /admin; sin enlace, el botón abre WhatsApp con el producto ya escrito.
                    href={p.url ?? whatsappUrl(`${locale === "es" ? "Hola, quiero información de" : "Hi, I'd like to know more about"} ${p.name}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className={styles.key} aria-hidden="true">{badge(p)}</span>
                    <span>
                      <b>{p.name}</b>
                      <span className={styles.desc}>{p.tagline[locale]}</span>
                    </span>
                    <span className={styles.go} aria-hidden="true">→</span>
                  </a>
                  <Link className={styles.info} href={`/${locale}/productos/${p.slug}`} aria-label={`${PAGE_UI[locale].more}: ${p.name}`}>{PAGE_UI[locale].more}</Link>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Game({ locale, t, raw, products }: Props & { products: readonly HomeProduct[] }) {
  const game = featuredGame(products);
  if (!game) return null;
  // La última palabra del nombre va en el color de acento ("Patria Milagro Game" → "Game").
  const words = game.name.split(" ");
  const accent = words.length > 1 ? words.pop() : null;
  const image = plain(raw, "game", "image");
  const cta = loc(raw, "game", "cta", locale, t.game.cta);

  return (
    <section className={styles.game} id="juego" aria-labelledby="juego-t">
      <div className={styles.gameWrap}>
        {image ? (
          <div className={`${styles.shot} ${styles.shotImage} rv`}>
            <Image src={mediaUrl(image)} alt={game.name} fill sizes="(max-width: 860px) 92vw, 600px" className={styles.shotCover} />
          </div>
        ) : (
          <div className={`${styles.shot} rv`} role="img" aria-label={t.game.shotTitle}>
            <span className={styles.shotText}><b>{t.game.shotTitle}</b>{t.game.shotText}</span>
          </div>
        )}
        <div className="rv">
          <h2 id="juego-t">{accent ? <>{words.join(" ")} <em>{accent}</em></> : game.name}</h2>
          <p>{loc(raw, "game", "text", locale, t.game.text)}</p>
          {/* El enlace se edita en /admin > Productos (el producto de la categoría Juegos). */}
          {game.url ? (
            <a className="btn btn-sun" href={game.url} target="_blank" rel="noopener noreferrer">{cta}</a>
          ) : (
            <a className="btn btn-sun" href="#contacto">{cta}</a>
          )}
          <Link className={styles.gameInfo} href={`/${locale}/productos/${game.slug}`} aria-label={`${PAGE_UI[locale].more}: ${game.name}`}>{PAGE_UI[locale].more}</Link>
        </div>
      </div>
    </section>
  );
}

export function Process({ locale, t, raw }: Props) {
  const steps = stepsOf(raw, locale, t.process.steps);
  return (
    <section className={styles.process} id="proceso" aria-labelledby="proceso-t">
      <div className={styles.processWrap}>
        <h2 id="proceso-t" className="rv">{loc(raw, "process", "title", locale, t.process.title)}</h2>
        <div className={styles.track} style={{ "--cols": Math.min(steps.length, 4) } as CSSProperties}>
          {steps.map((s, i) => (
            <div key={`${i}-${s.title}`} className={`${styles.step} rv`} data-n={i + 1} style={color(STEP_COLORS[i % STEP_COLORS.length])}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Clients({ locale, t, raw, clients }: Props & { clients: HomeClient[] }) {
  // Sin clientes publicados no hay sección: nunca se muestran clientes de relleno.
  if (!clients.length) return null;
  return (
    <section className={styles.clients} id="clientes" aria-labelledby="clientes-t">
      <div className={styles.clientsWrap}>
        <div className="rv">
          <h2 id="clientes-t">{loc(raw, "clients", "title", locale, t.clients.title)}</h2>
          <p className={styles.lead}>{loc(raw, "clients", "lead", locale, t.clients.lead)}</p>
        </div>
        <ul className={styles.reviews}>
          {clients.map((c) => (
            <li key={c.slug} className="rv">
              <blockquote>{c.review[locale]}</blockquote>
              <div className={styles.reviewer}>
                {c.logo ? (
                  <span className={styles.logo}>
                    <Image src={mediaUrl(c.logo)} alt="" fill sizes="120px" className={styles.logoImg} />
                  </span>
                ) : (
                  <span className={styles.logoText} aria-hidden="true">{c.name.charAt(0).toUpperCase()}</span>
                )}
                <b>{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.name}</a> : c.name}</b>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Contact({ locale, t, raw }: Props) {
  const whatsapp = plain(raw, "contact", "whatsapp", SITE.whatsapp);
  const cta = button(raw, "contact", "btn_label", "btn_url", locale, {
    label: t.cta.whatsapp,
    href: whatsapp === SITE.whatsapp ? whatsappUrl() : `https://wa.me/${whatsapp}`,
  });
  const email = plain(raw, "contact", "email", SITE.email);
  const socials = socialsOf(raw);

  return (
    <section className={styles.contact} id="contacto" aria-labelledby="contacto-t">
      <div className={styles.contactWrap}>
        <div className="rv">
          <h2 id="contacto-t">{loc(raw, "contact", "title", locale, t.contact.title)}</h2>
          <p className={styles.where}>{loc(raw, "contact", "where", locale, t.contact.where)}</p>
          <a className={`btn ${styles.btnDark}`} href={cta.href} {...ext(cta.external)}>{cta.label}</a>
        </div>
        <ul className={`${styles.lines} rv`}>
          <li><small>WhatsApp</small><a href={`https://wa.me/${whatsapp}`}>{plain(raw, "contact", "whatsapp_display", SITE.whatsappDisplay)}</a></li>
          <li><small>{t.contact.email}</small><a href={`mailto:${email}`}>{email}</a></li>
          {socials.map((n) => (
            <li key={n.url}><small>{n.name}</small><a href={n.url} target="_blank" rel="noopener noreferrer">{n.handle}</a></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
