import { PLATFORM_DETAIL, PLATFORM_ROWS, PRODUCTS, SERVICE_COLORS, STEP_COLORS } from "@/content/catalog";
import type { CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { SITE, whatsappUrl } from "@/lib/site";
import styles from "./sections.module.css";

type Props = { locale: Locale; t: Dictionary };
type CSSVars = CSSProperties & { "--c"?: string };
const color = (c: string): CSSVars => ({ "--c": c });

export function Services({ t }: Pick<Props, "t">) {
  return (
    <section className={styles.services} id="servicios" aria-labelledby="servicios-t">
      <div className={styles.servicesWrap}>
        <div className="rv">
          <h2 id="servicios-t">{t.services.title}</h2>
          <p className={styles.lead}>{t.services.lead}</p>
        </div>
        <div>
          {t.services.groups.map((g, i) => (
            <div key={g.title} className={`${styles.group} rv`} style={color(SERVICE_COLORS[i])}>
              <h3>{g.title}</h3>
              <p>{g.text}</p>
              <ul>
                {g.items.map((item) => (
                  <li key={item}><i aria-hidden="true" />{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Platform({ locale, t }: Props) {
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  return (
    <section className={styles.platform} id="productos" aria-labelledby="plataforma-t">
      <div className={styles.platformWrap}>
        <h2 id="plataforma-t" className="rv">{t.platform.title}</h2>
        <p className={`${styles.platformLead} rv`}>{t.platform.lead}</p>
        <div className={styles.cats}>
          {PLATFORM_ROWS.map((row) => (
            <div key={row.group} className={`${styles.catRow} rv`}>
              <h3>{t.platform[row.group]}</h3>
              <div>
                {row.ids.map((id) => {
                  const p = byId[id];
                  return (
                    <a
                      key={id}
                      className={styles.prod}
                      style={color(p.color)}
                      href={whatsappUrl(`${locale === "es" ? "Hola, quiero información de" : "Hi, I'd like to know more about"} ${p.name}`)}
                    >
                      <span className={styles.key} aria-hidden="true">{p.key}</span>
                      <span>
                        <b>{p.name}</b>
                        <span className={styles.desc}>{PLATFORM_DETAIL[id][locale]}</span>
                      </span>
                      <span className={styles.go} aria-hidden="true">→</span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Game({ t }: Pick<Props, "t">) {
  return (
    <section className={styles.game} id="juego" aria-labelledby="juego-t">
      <div className={styles.gameWrap}>
        <div className={`${styles.shot} rv`} role="img" aria-label={t.game.shotTitle}>
          <span className={styles.shotText}><b>{t.game.shotTitle}</b>{t.game.shotText}</span>
        </div>
        <div className="rv">
          <h2 id="juego-t">{t.game.title} <em>{t.game.titleAccent}</em></h2>
          <p>{t.game.text}</p>
          <a className="btn btn-sun" href="#contacto">{t.game.cta}</a>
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

export function Contact({ t }: Pick<Props, "t">) {
  return (
    <section className={styles.contact} id="contacto" aria-labelledby="contacto-t">
      <div className={styles.contactWrap}>
        <div className="rv">
          <h2 id="contacto-t">{t.contact.title}</h2>
          <p className={styles.where}>{t.contact.where}</p>
          <a className={`btn ${styles.btnDark}`} href={whatsappUrl()}>{t.cta.whatsapp}</a>
        </div>
        <ul className={`${styles.lines} rv`}>
          <li><small>WhatsApp</small><a href={whatsappUrl()}>{SITE.whatsappDisplay}</a></li>
          <li><small>{t.contact.email}</small><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
          <li><small>Instagram</small><a href={SITE.instagram} rel="noopener">{SITE.handle}</a></li>
          <li><small>TikTok</small><a href={SITE.tiktok} rel="noopener">{SITE.handle}</a></li>
        </ul>
      </div>
    </section>
  );
}
