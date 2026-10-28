"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { Product } from "@/content/catalog";
import type { Locale } from "@/i18n/config";
import { Controller } from "./Controller";
import { LAPTOP, PHONE } from "./screens";
import styles from "./hero.module.css";

const CYCLE_MS = 5000;
const PAUSE_MS = 12000;

type Labels = { sample: string; padLabel: string; prev: string; next: string; padHint: string };

export function HeroStage({ locale, labels, products }: { locale: Locale; labels: Labels; products: readonly Product[] }) {
  const [current, setCurrent] = useState(0);
  const [pressed, setPressed] = useState<number | null>(null);
  const [led, setLed] = useState<number | null>(null);

  const currentRef = useRef(0);
  const hover = useRef(false);
  const holdUntil = useRef(0);
  const nextAt = useRef(0);

  const select = useCallback((index: number, userAction: boolean) => {
    currentRef.current = index;
    setCurrent(index);
    setPressed(index);
    window.setTimeout(() => setPressed((p) => (p === index ? null : p)), userAction ? 160 : 280);
    if (userAction) { holdUntil.current = Date.now() + PAUSE_MS; nextAt.current = 0; }
  }, []);

  // Un solo reloj: avanza el producto cada 5 s y alimenta la pantalla LED. La persona manda:
  // al pasar el cursor o usar el control se pausa, y retoma 12 s después.
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => {
      const now = Date.now();
      if (reduce || hover.current || document.hidden || now < holdUntil.current) {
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

  const p = products[current];

  return (
    <div
      className={styles.stage}
      style={{ "--c": p.color } as CSSProperties}
      onMouseEnter={() => { hover.current = true; }}
      onMouseLeave={() => { hover.current = false; }}
      onKeyDown={onKeyDown}
    >
      <div className={styles.devs}>
        <div className={styles.laptop}>
          <div className={styles.screen}>
            <div key={p.id} className={styles.fade} dangerouslySetInnerHTML={{ __html: LAPTOP[p.id](p.color) }} />
          </div>
          <span className={styles.sample}>{labels.sample}</span>
          <div className={styles.base} />
        </div>
        <div className={styles.phone} aria-hidden="true">
          <div className={styles.screen}>
            <div key={p.id} className={styles.fade} dangerouslySetInnerHTML={{ __html: PHONE[p.id](p.color) }} />
          </div>
        </div>
      </div>

      <div className={styles.caption} aria-live="polite">
        <b>{p.name}</b>
        <span>{p.category[locale]} · {p.tagline[locale]}</span>
      </div>

      <Controller
        products={products}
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
