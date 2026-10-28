"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LANG_COOKIE, locales, type Locale } from "@/i18n/config";
import { LogoMark } from "./Logo";
import styles from "./Header.module.css";

type Labels = {
  services: string;
  products: string;
  game: string;
  contact: string;
  menu: string;
  close: string;
  language: string;
};

function rememberLocale(to: Locale) {
  document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
}

export function Header({ locale, labels }: { locale: Locale; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const home = `/${locale}`;
  const links = [
    { href: `${home}#servicios`, label: labels.services },
    { href: `${home}#productos`, label: labels.products },
    { href: `${home}#juego`, label: labels.game },
    { href: `${home}#contacto`, label: labels.contact },
  ];

  // Misma página en el otro idioma: cambia solo el primer segmento de la ruta.
  const switchHref = (to: Locale) => `/${to}${pathname.replace(/^\/[^/]+/, "")}`;

  const langSwitch = (
    <div className={styles.lang} role="group" aria-label={labels.language}>
      {locales.map((l) => (
        <Link
          key={l}
          href={switchHref(l)}
          hrefLang={l}
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => {
            rememberLocale(l);
            setOpen(false);
          }}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      <header className={`${styles.bar} ${solid ? styles.solid : ""}`}>
        <Link href={home} className={styles.brand} aria-label="Capital Games Colombia">
          <LogoMark />
          <span>
            <b>CAPITAL GAMES</b>
            <small>COLOMBIA</small>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Principal">
          {links.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
          {langSwitch}
        </nav>

        <button
          type="button"
          className={styles.burger}
          aria-expanded={open}
          aria-controls="menu-movil"
          aria-label={open ? labels.close : labels.menu}
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span /><span />
        </button>
      </header>

      <div id="menu-movil" className={`${styles.sheet} ${open ? styles.open : ""}`} inert={!open}>
        {links.map((l) => (
          <a key={l.href} href={l.href} className={styles.big} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
        {langSwitch}
      </div>
    </>
  );
}
