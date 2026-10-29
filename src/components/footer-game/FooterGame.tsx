"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SpaceGame } from "./engine";
import { GameSound, readMuted } from "./sound";
import styles from "./footer-game.module.css";

export type FooterGameLabels = {
  hint: string; hintTouch: string; score: string; over: string; again: string; againTouch: string;
  left: string; right: string; fire: string; mute: string; unmute: string;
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
  const soundRef = useRef<GameSound | null>(null);
  const [muted, setMuted] = useState(readMuted);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!playable || !footer || !canvas) return;

    // El audio se activa con el primer clic o toque (los navegadores no permiten sonido antes).
    const sound = new GameSound();
    soundRef.current = sound;
    const game = new SpaceGame(canvas, touch, {
      score: labels.score, over: labels.over, again: touch ? labels.againTouch : labels.again,
    }, sound);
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
      sound.unlock();   // cualquier clic o toque en el pie activa el audio
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if ((e.target as Element).closest("a, button")) return;
      game.fire();
    };
    // Táctil: se desliza el dedo de lado a lado para mover la nave (sin tocar los botones ni los enlaces).
    // La nave se mueve lo mismo que el dedo, así no queda tapada por él.
    let drag: { id: number; startX: number; shipX: number } | null = null;
    const onTouchDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || drag || (e.target as Element).closest("a, button")) return;
      drag = { id: e.pointerId, startX: e.clientX, shipX: game.shipX };
    };
    const onTouchMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      game.setDragX(drag.shipX + (e.clientX - drag.startX));
    };
    const onTouchEnd = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      game.setDragX(null);
    };
    const onHidden = () => { if (document.hidden) game.stop(); };
    footer.addEventListener("pointermove", onMove);
    footer.addEventListener("pointerdown", onDown);
    if (touch) {
      footer.addEventListener("pointerdown", onTouchDown);
      footer.addEventListener("pointermove", onTouchMove);
      footer.addEventListener("pointerup", onTouchEnd);
      footer.addEventListener("pointercancel", onTouchEnd);
    }
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      game.stop();
      sound.close();
      gameRef.current = null;
      soundRef.current = null;
      resize.disconnect();
      visible.disconnect();
      footer.removeEventListener("pointermove", onMove);
      footer.removeEventListener("pointerdown", onDown);
      footer.removeEventListener("pointerdown", onTouchDown);
      footer.removeEventListener("pointermove", onTouchMove);
      footer.removeEventListener("pointerup", onTouchEnd);
      footer.removeEventListener("pointercancel", onTouchEnd);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [playable, touch, labels.score, labels.over, labels.again, labels.againTouch]);

  const toggleSound = () => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.unlock();
    const next = !sound.isMuted;
    sound.setMuted(next);
    setMuted(next);
  };

  return (
    <footer
      ref={footerRef}
      className={styles.footer}
      data-game={playable ? "true" : "false"}
      data-playing={playable && active && !touch ? "true" : "false"}
    >
      {playable && <canvas ref={canvasRef} className={`${styles.canvas} ${active ? styles.on : ""}`} aria-hidden="true" />}
      {playable && <p className={`${styles.hint} ${active ? styles.on : ""}`} aria-hidden="true">{touch ? labels.hintTouch : labels.hint}</p>}

      {playable && (
        <button type="button" className={`${styles.soundBtn} ${active ? styles.on : ""}`} onClick={toggleSound}
          aria-pressed={!muted} aria-label={muted ? labels.unmute : labels.mute}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
            {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></>}
          </svg>
        </button>
      )}

      {playable && touch && (
        <div ref={controlsRef} className={`${styles.controls} ${active ? styles.on : ""}`} role="group" aria-label={labels.fire}>
          <button
            type="button" className={`${styles.ctl} ${styles.fireBtn}`} aria-label={labels.fire}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); gameRef.current?.setFiring(true); gameRef.current?.fire(); }}
            onPointerUp={() => gameRef.current?.setFiring(false)} onPointerCancel={() => gameRef.current?.setFiring(false)}
          >{labels.fire}</button>
        </div>
      )}

      <div className={styles.bar}>{children}</div>
    </footer>
  );
}
