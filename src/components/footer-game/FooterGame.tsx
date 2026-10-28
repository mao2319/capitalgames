"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SpaceGame } from "./engine";
import styles from "./footer-game.module.css";

export type FooterGameLabels = {
  hint: string; hintTouch: string; score: string; over: string; again: string; againTouch: string;
  left: string; right: string; fire: string;
};

const mq = (query: string) => ({
  subscribe: (cb: () => void) => { const q = matchMedia(query); q.addEventListener("change", cb); return () => q.removeEventListener("change", cb); },
  get: () => matchMedia(query).matches,
});
const TOUCH = mq("(pointer: coarse), (max-width: 860px)");
const REDUCE = mq("(prefers-reduced-motion: reduce)");

/**
 * Pie de página. Al llegar al final de la página se convierte en un juego de naves: el mouse es la nave
 * y cada clic dispara a los meteoros y naves que aparecen al azar. En móvil hay botones para mover y disparar.
 * Con «reducir movimiento» activado en el sistema, o si se desactiva en /admin, es un pie de página normal.
 */
export function FooterGame({ enabled, labels, children }: { enabled: boolean; labels: FooterGameLabels; children: ReactNode }) {
  const touch = useSyncExternalStore(TOUCH.subscribe, TOUCH.get, () => false);
  const reduce = useSyncExternalStore(REDUCE.subscribe, REDUCE.get, () => true);
  const playable = enabled && !reduce;

  const [active, setActive] = useState(false);
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<SpaceGame | null>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!playable || !footer || !canvas) return;

    const game = new SpaceGame(canvas, touch, {
      score: labels.score, over: labels.over, again: touch ? labels.againTouch : labels.again,
    });
    gameRef.current = game;

    const fit = () => {
      const box = footer.getBoundingClientRect();
      // En móvil la nave se queda por encima de los controles y del texto del pie.
      const controls = controlsRef.current?.getBoundingClientRect();
      game.resize(box.width, box.height, controls ? box.bottom - controls.top + 10 : 0);
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(footer);

    // El juego corre solo mientras el pie de página se ve (al llegar al final de la página).
    const visible = new IntersectionObserver(
      ([entry]) => {
        const on = entry.intersectionRatio >= 0.5;
        setActive(on);
        if (on) game.start(); else game.stop();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    visible.observe(footer);

    // Mouse: la nave sigue al puntero y cada clic dispara. Sobre un enlace la nave se atenúa y el clic sigue a su destino.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      game.setPointer({ x: e.clientX - r.left, y: e.clientY - r.top });
      const overLink = !!(e.target as Element).closest("a, button");
      game.setOverLink(overLink);
      footer.dataset.over = overLink ? "true" : "false";
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if ((e.target as Element).closest("a, button")) return;
      game.fire();
    };
    const onHidden = () => { if (document.hidden) game.stop(); };
    footer.addEventListener("pointermove", onMove);
    footer.addEventListener("pointerdown", onDown);
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      game.stop();
      gameRef.current = null;
      resize.disconnect();
      visible.disconnect();
      footer.removeEventListener("pointermove", onMove);
      footer.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [playable, touch, labels.score, labels.over, labels.again, labels.againTouch]);

  return (
    <footer
      ref={footerRef}
      className={styles.footer}
      data-game={playable ? "true" : "false"}
      data-playing={playable && active && !touch ? "true" : "false"}
    >
      {playable && <canvas ref={canvasRef} className={`${styles.canvas} ${active ? styles.on : ""}`} aria-hidden="true" />}
      {playable && <p className={`${styles.hint} ${active ? styles.on : ""}`} aria-hidden="true">{touch ? labels.hintTouch : labels.hint}</p>}

      {playable && touch && (
        <div ref={controlsRef} className={`${styles.controls} ${active ? styles.on : ""}`} role="group" aria-label={labels.fire}>
          <button
            type="button" className={styles.ctl} aria-label={labels.left}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); gameRef.current?.setMove(-1); }}
            onPointerUp={() => gameRef.current?.setMove(0)} onPointerCancel={() => gameRef.current?.setMove(0)}
          >◀</button>
          <button
            type="button" className={`${styles.ctl} ${styles.fireBtn}`} aria-label={labels.fire}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); gameRef.current?.setFiring(true); gameRef.current?.fire(); }}
            onPointerUp={() => gameRef.current?.setFiring(false)} onPointerCancel={() => gameRef.current?.setFiring(false)}
          >{labels.fire}</button>
          <button
            type="button" className={styles.ctl} aria-label={labels.right}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); gameRef.current?.setMove(1); }}
            onPointerUp={() => gameRef.current?.setMove(0)} onPointerCancel={() => gameRef.current?.setMove(0)}
          >▶</button>
        </div>
      )}

      <div className={styles.bar}>{children}</div>
    </footer>
  );
}
