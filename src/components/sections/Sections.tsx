import { ext } from "@/components/ext";
import { PAD_BUTTONS, SERVICE_COLORS, STEP_COLORS, type HomeProduct, type PadSlots } from "@/content/catalog";
import type { CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { featuredGame, groupPlatform } from "@/lib/products";
import type { ServiceGroup } from "@/lib/services";
import { pick, type ResolvedButton, type ResolvedSocial, type SiteSettings } from "@/lib/settings";
import { SITE, whatsappUrl } from "@/lib/site";
import styles from "./sections.module.css";

type Props = { locale: Locale; t: Dictionary };
type CSSVars = CSSProperties & { "--c"?: string };
const color = (c: string): CSSVars => ({ "--c": c });

export function Services({ locale, t, groups, section }: Props & { groups: ServiceGroup[] | null; section: SiteSettings["services_section"] }) {
  const title = pick(section.title_es, section.title_en, locale, t.services.title);
  const lead = pick(section.lead_es, section.lead_en, locale, t.services.lead);
  // Contenido de /admin/servicios; si la base no responde, el texto por defecto del diccionario.
  const list = groups
    ? groups.map((g) => ({ key: g.slug, title: g.name[locale], text: g.text[locale], items: g.items.map((i) => ({ key: i.slug, name: i.name[locale] })) }))
    : t.services.groups.map((g) => ({ key: g.title, title: g.title, text: g.text, items: g.items.map((n) => ({ key: n, name: n })) }));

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
              <h3>{g.title}</h3>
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

export function Platform({ locale, t, products, slots }: Props & { products: readonly HomeProduct[]; slots: PadSlots }) {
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
        <h2 id="plataforma-t" className="rv">{t.platform.title}</h2>
        <p className={`${styles.platformLead} rv`}>{t.platform.lead}</p>
        <div className={styles.cats}>
          {groups.map(({ category, items }) => (
            <div key={category.slug} className={`${styles.catRow} rv`}>
              <h3>{category.name[locale]}</h3>
              <div>
                {items.map((p) => (
                  <a
                    key={p.slug}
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
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Game({ t, products }: Pick<Props, "t"> & { products: readonly HomeProduct[] }) {
  const game = featuredGame(products);
  if (!game) return null;
  // La última palabra del nombre va en el color de acento ("Patria Milagro Game" → "Game").
  const words = game.name.split(" ");
  const accent = words.length > 1 ? words.pop() : null;
  return (
    <section className={styles.game} id="juego" aria-labelledby="juego-t">
      <div className={styles.gameWrap}>
        <div className={`${styles.shot} rv`} role="img" aria-label={t.game.shotTitle}>
          <span className={styles.shotText}><b>{t.game.shotTitle}</b>{t.game.shotText}</span>
        </div>
        <div className="rv">
          <h2 id="juego-t">{accent ? <>{words.join(" ")} <em>{accent}</em></> : game.name}</h2>
          <p>{t.game.text}</p>
          {/* El enlace se edita en /admin > Productos. */}
          {game.url ? (
            <a className="btn btn-sun" href={game.url} target="_blank" rel="noopener noreferrer">{t.game.cta}</a>
          ) : (
            <a className="btn btn-sun" href="#contacto">{t.game.cta}</a>
          )}
        </div>
      </div>
    </section>
  );
}

export function Process({ t }: Pick<Props, "t">) {
  return (
    <section className={styles.process} aria-labelledby="proceso-t">
      <div className={styles.processWrap}>
        <h2 id="proceso-t" className="rv">{t.process.title}</h2>
        <div className={styles.track}>
          {t.process.steps.map((s, i) => (
            <div key={s.title} className={`${styles.step} rv`} data-n={i + 1} style={color(STEP_COLORS[i])}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact({ t, cta, title, social }: Pick<Props, "t"> & { cta: ResolvedButton; title: string; social: ResolvedSocial }) {
  return (
    <section className={styles.contact} id="contacto" aria-labelledby="contacto-t">
      <div className={styles.contactWrap}>
        <div className="rv">
          <h2 id="contacto-t">{title}</h2>
          <p className={styles.where}>{t.contact.where}</p>
          <a className={`btn ${styles.btnDark}`} href={cta.href} {...ext(cta.external)}>{cta.label}</a>
        </div>
        <ul className={`${styles.lines} rv`}>
          <li><small>WhatsApp</small><a href={whatsappUrl()}>{SITE.whatsappDisplay}</a></li>
          <li><small>{t.contact.email}</small><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
          <li><small>Instagram</small><a href={social.instagram.url} rel="noopener">{social.instagram.handle}</a></li>
          <li><small>TikTok</small><a href={social.tiktok.url} rel="noopener">{social.tiktok.handle}</a></li>
        </ul>
      </div>
    </section>
  );
}
