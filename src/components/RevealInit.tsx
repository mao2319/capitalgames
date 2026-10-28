"use client";

import { useEffect } from "react";

/**
 * Entrada suave de las secciones al hacer scroll. Sin JavaScript (o con movimiento reducido)
 * todo el contenido queda visible: la clase "reveal-on" solo se añade cuando ya hay observador.
 */
export function RevealInit() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { threshold: 0.15 },
    );
    document.querySelectorAll(".rv").forEach((n) => io.observe(n));
    root.classList.add("reveal-on");
    return () => { io.disconnect(); root.classList.remove("reveal-on"); };
  }, []);
  return null;
}
