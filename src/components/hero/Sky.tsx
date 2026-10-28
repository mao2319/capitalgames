"use client";

import { useEffect, useRef } from "react";
import styles from "./hero.module.css";

const TINTS = [
  [255, 255, 255], [255, 255, 255], [255, 255, 255],
  [185, 208, 255], [255, 226, 190], [255, 196, 160],
] as const;

type Star = {
  x: number; y: number; b: number; rad: number; c: readonly number[];
  f1: number; f2: number; f3: number; p1: number; p2: number; p3: number; spike: boolean;
};
type Shoot = { x: number; y: number; vx: number; vy: number; t0: number; life: number };

/** Cielo estrellado: centelleo irregular, giro muy lento y una estrella fugaz ocasional. */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, visible = true;
    let stars: Star[] = [];
    let shoot: Shoot | null = null;
    let nextShoot = performance.now() + 4000;

    const build = () => {
      W = host.clientWidth; H = host.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr;
      let sd = 11;
      const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      stars = Array.from({ length: Math.round((W * H) / 5200) }, () => {
        const m = Math.pow(r(), 2.6); // pocas estrellas brillantes, muchas tenues
        return {
          x: (r() * 1.5 - 0.25) * W, y: (r() * 1.5 - 0.25) * H, b: 0.22 + 0.78 * m, rad: 0.45 + 1.25 * m,
          c: TINTS[Math.floor(r() * TINTS.length)],
          f1: 0.0011 + r() * 0.0042, f2: 0.0007 + r() * 0.0031, f3: 0.00035 + r() * 0.0011,
          p1: r() * 6.28, p2: r() * 6.28, p3: r() * 6.28, spike: m > 0.62 && r() < 0.45,
        };
      });
    };

    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (!reduce) { ctx.translate(W / 2, H / 2); ctx.rotate(t * 0.0000009); ctx.translate(-W / 2, -H / 2); }
      for (const st of stars) {
        const w = reduce ? 0.7 : 0.62 + 0.38 * Math.sin(t * st.f1 + st.p1) * Math.sin(t * st.f2 + st.p2);
        const fl = reduce ? 0 : Math.pow(Math.max(0, Math.sin(t * st.f3 + st.p3)), 30);
        const a = Math.min(1, st.b * (w + fl * 0.9));
        const rad = st.rad * (0.8 + 0.3 * w + fl * 0.6);
        const [R, G, B] = st.c;
        if (st.b > 0.55) {
          const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, rad * 6);
          g.addColorStop(0, `rgba(${R},${G},${B},${(a * 0.35).toFixed(3)})`);
          g.addColorStop(1, `rgba(${R},${G},${B},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(st.x - rad * 6, st.y - rad * 6, rad * 12, rad * 12);
        }
        ctx.fillStyle = `rgba(${R},${G},${B},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(st.x, st.y, rad, 0, 6.283); ctx.fill();
        if (st.spike && a > 0.45) {
          const L = rad * (5 + 9 * a);
          ctx.strokeStyle = `rgba(${R},${G},${B},${(a * 0.55).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(st.x - L, st.y); ctx.lineTo(st.x + L, st.y);
          ctx.moveTo(st.x, st.y - L); ctx.lineTo(st.x, st.y + L);
          ctx.stroke();
        }
      }
      ctx.restore();

      if (reduce) return;
      if (!shoot && t > nextShoot) {
        shoot = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.35, vx: 0.9 + Math.random() * 0.4, vy: 0.35 + Math.random() * 0.25, t0: t, life: 750 };
      }
      if (shoot) {
        const k = (t - shoot.t0) / shoot.life;
        if (k >= 1) { shoot = null; nextShoot = t + 9000 + Math.random() * 12000; return; }
        const hx = shoot.x + shoot.vx * (t - shoot.t0) * 0.7;
        const hy = shoot.y + shoot.vy * (t - shoot.t0) * 0.7;
        const len = Math.hypot(shoot.vx, shoot.vy);
        const tx = hx - (shoot.vx / len) * 140, ty = hy - (shoot.vy / len) * 140;
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(1, `rgba(255,255,255,${(0.9 * Math.sin(Math.PI * k)).toFixed(3)})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      }
    };

    const loop = (t: number) => { if (visible) draw(t); raf = requestAnimationFrame(loop); };

    build(); draw(performance.now());
    const ro = new ResizeObserver(() => { build(); draw(performance.now()); });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className={styles.sky} aria-hidden="true" />;
}
