"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Image from "next/image";
import type { HomeProduct, PadSlots } from "@/content/catalog";
import { ext } from "@/components/ext";
import { fitStyle } from "@/lib/fit";
import { mediaUrl } from "@/lib/media";
import type { Locale } from "@/i18n/config";
import { Controller } from "./Controller";
import { LAPTOP, PHONE } from "./screens";
import styles from "./hero.module.css";

const CYCLE_MS = 5000;
const PAUSE_MS = 12000;

type Labels = { sample: string; padLabel: string; prev: string; next: string; padHint: string };

export function HeroStage({ locale, labels, products, slots }: { locale: Locale; labels: Labels; products: readonly HomeProduct[]; slots: PadSlots }) {
  const [current, setCurrent] = useState(0);
  const [pressed, setPressed] = useState<number | null>(null);
  const [led, setLed] = useState<number | null>(null);

  const currentRef = useRef(0);
  const holdUntil = useRef(0);
  const nextAt = useRef(0);

  const select = useCallback((index: number, userAction: boolean) => {
    currentRef.current = index;
    setCurrent(index);
    setPressed(index);
    window.setTimeout(() => setPressed((p) => (p === index ? null : p)), userAction ? 160 : 280);
    if (userAction) { holdUntil.current = Date.now() + PAUSE_MS; nextAt.current = 0; }
  }, []);

  // Un solo reloj: avanza el producto cada 5 s y alimenta la pantalla LED. Pasar el mouse por encima no lo afecta;
  // solo se pausa cuando la persona usa el control (botones, cruceta o flechas) y retoma 12 s después.
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => {
      const now = Date.now();
      if (reduce || document.hidden || now < holdUntil.current) {
        nextAt.current = 0; setLed(null); return;
      }
      if (!nextAt.current) nextAt.current = now + CYCLE_MS;
      if (now >= nextAt.current) {
        select((currentRef.current + 1) % products.length, false);
        nextAt.current = now + CYCLE_MS;
      }
      // 5,4,3,2,1,0: el 5 y el 0 duran medio segundo, el resto uno.
      setLed(Math.min(5, Math.max(0, Math.round((nextAt.current - now) / 1000))));
    }, 100);
    return () => window.clearInterval(id);
  }, [select, products.length]);

  const step = (direction: 1 | -1) => select((currentRef.current + direction + products.length) % products.length, true);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    step(e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1);
  };

  const p = products[current] ?? products[0];
  // Clic en el banner: el enlace propio del banner (si se configuró) o, si no, el del producto.
  const href = p.bannerUrl || p.url;
  const external = !!href && /^https?:\/\//i.test(href);

  return (
    <div
      className={styles.stage}
      style={{ "--c": p.color } as CSSProperties}
      onKeyDown={onKeyDown}
    >
      <div className={styles.devs}>
        <div className={styles.laptop}>
          <div className={styles.screen}>
            {p.bannerDesktop ? (
              <div key={p.slug} className={styles.fade}>
                <Image src={mediaUrl(p.bannerDesktop)} alt={p.name} fill sizes="(max-width: 860px) 92vw, 680px" className={styles.cover} style={fitStyle(p.bannerDesktopFit, 16 / 10)} priority={current === 0} />
              </div>
            ) : (
              <div key={p.slug} className={styles.fade} dangerouslySetInnerHTML={{ __html: LAPTOP[p.screen](p.color) }} />
            )}
            {href && <a className={styles.hit} href={href} {...ext(external)} aria-label={p.name} />}
          </div>
          {!p.bannerDesktop && <span className={styles.sample}>{labels.sample}</span>}
          <div className={styles.base} />
        </div>
        <div className={styles.phone} aria-hidden="true">
          <div className={styles.screen}>
            {p.bannerMobile ? (
              <div key={p.slug} className={styles.fade}>
                <Image src={mediaUrl(p.bannerMobile)} alt="" fill sizes="180px" className={styles.cover} style={fitStyle(p.bannerMobileFit, 9 / 18)} />
              </div>
            ) : (
              <div key={p.slug} className={styles.fade} dangerouslySetInnerHTML={{ __html: PHONE[p.screen](p.color) }} />
            )}
            {href && <a className={styles.hit} href={href} {...ext(external)} tabIndex={-1} aria-label={p.name} />}
          </div>
        </div>
      </div>

      <div className={styles.caption} aria-live="polite">
        <b>{p.name}</b>
        <span>{p.category.name[locale]}{p.tagline[locale] ? ` · ${p.tagline[locale]}` : ""}</span>
      </div>

      <Controller
        products={products}
        slots={slots}
        current={current}
        pressed={pressed}
        led={led}
        labels={{ prev: labels.prev, next: labels.next, group: labels.padLabel }}
        onPick={(i) => select(i, true)}
        onStep={step}
      />
      <p className={styles.hint}>{labels.padHint}</p>
    </div>
  );
}
