"use client";

import type { KeyboardEvent } from "react";
import type { HomeProduct, PadSlots } from "@/content/catalog";
import styles from "./hero.module.css";

const SEGMENTS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "-": "g",
};

/** Un dígito de siete segmentos. */
function Digit({ x, y, ch }: { x: number; y: number; ch: string }) {
  const w = 9, h = 16, t = 2.2, m = h / 2;
  const rects: [number, number, number, number][] = [
    [x + 1.2, y, w - 2.4, t], [x + w - t, y + 1.2, t, m - 1.8], [x + w - t, y + m + 0.6, t, m - 1.8],
    [x + 1.2, y + h - t, w - 2.4, t], [x, y + m + 0.6, t, m - 1.8], [x, y + 1.2, t, m - 1.8],
    [x + 1.2, y + m - t / 2, w - 2.4, t],
  ];
  const on = SEGMENTS[ch] ?? "";
  return (
    <g>
      {rects.map(([rx, ry, rw, rh], i) => (
        <rect key={i} className={on.includes("abcdefg"[i]) ? styles.segOn : styles.seg} x={rx} y={ry} width={rw} height={rh} rx={0.8} />
      ))}
    </g>
  );
}

type Props = {
  /** Productos del inicio; los botones del control abren los que se asignan en /admin/control. */
  products: readonly Pick<HomeProduct, "name" | "color">[];
  slots: PadSlots;
  current: number;
  pressed: number | null;
  /** 5..0 mientras cuenta; null en pausa. */
  led: number | null;
  labels: { prev: string; next: string; group: string };
  onPick: (index: number) => void;
  onStep: (direction: 1 | -1) => void;
};

const onActivate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
};

export function Controller({ products, slots, current, pressed, led, labels, onPick, onStep }: Props) {
  /** Gatillo (L o R) en la parte superior del control. */
  const shoulder = (i: number | undefined, x: number, letter: string) => i === undefined || i >= products.length ? (
    <g aria-hidden="true" pointerEvents="none" opacity={0.28}>
      <rect x={x} y={26} width={86} height={16} rx={8} fill="#1a2050" stroke="#3a4180" strokeWidth={1} />
      <text className={styles.letter} x={x + 43} y={38} textAnchor="middle" style={{ fill: "#7882d0", fontSize: 10 }}>{letter}</text>
    </g>
  ) : (
    <g
      className={styles.gb} role="button" tabIndex={0} aria-label={products[i].name} aria-pressed={current === i}
      onClick={() => onPick(i)} onKeyDown={onActivate(() => onPick(i))}
    >
      <title>{products[i].name}</title>
      <rect className={styles.ring} x={x - 4} y={22} width={94} height={24} rx={12} />
      <g className={`${styles.face} ${pressed === i ? styles.press : ""}`}>
        <rect x={x} y={28} width={86} height={16} rx={8} fill="#05071a" opacity={0.55} />
        <rect x={x} y={26} width={86} height={16} rx={8} fill={products[i].color} />
        <text className={styles.letter} x={x + 43} y={38} textAnchor="middle" style={{ fontSize: 10 }}>{letter}</text>
      </g>
    </g>
  );

  const face = (i: number | undefined, x: number, y: number, letter: string) => i === undefined || i >= products.length ? (
    // Botón sin producto asignado: se ve apagado y no es interactivo.
    <g aria-hidden="true" pointerEvents="none" opacity={0.28}>
      <circle cx={x} cy={y} r={14} fill="#1a2050" stroke="#3a4180" strokeWidth={1} />
      <text className={styles.letter} x={x} y={y + 4.2} textAnchor="middle" style={{ fill: "#7882d0", fontSize: letter.length > 1 ? 10 : undefined }}>{letter}</text>
    </g>
  ) : (
    <g
      className={styles.gb} role="button" tabIndex={0} aria-label={products[i].name} aria-pressed={current === i}
      onClick={() => onPick(i)} onKeyDown={onActivate(() => onPick(i))}
    >
      <title>{products[i].name}</title>
      <circle className={styles.ring} cx={x} cy={y} r={19} />
      <g className={`${styles.face} ${pressed === i ? styles.press : ""}`}>
        <circle cx={x} cy={y + 3} r={14} fill="#05071a" opacity={0.55} />
        <circle cx={x} cy={y} r={14} fill={products[i].color} />
        <circle cx={x} cy={y} r={14} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1} />
        <text className={styles.letter} x={x} y={y + 4.2} textAnchor="middle" style={letter.length > 1 ? { fontSize: 10 } : undefined}>{letter}</text>
      </g>
    </g>
  );

  const digit = led === null ? "-" : String(led);
  const tens = led === null ? "-" : "0";

  return (
    <div className={styles.pad} role="group" aria-label={labels.group}>
      <svg viewBox="0 0 440 215">
        <rect x="62" y="26" width="86" height="16" rx="8" fill="#0d1233" stroke="#3a4180" strokeWidth="1.2" />
        <rect x="292" y="26" width="86" height="16" rx="8" fill="#0d1233" stroke="#3a4180" strokeWidth="1.2" />
        {shoulder(slots.L, 62, "L")}
        {shoulder(slots.R, 292, "R")}
        <path d="M112 46H328C392 46 424 88 416 140C410 180 382 198 354 182C332 170 322 152 300 152H140C118 152 108 170 86 182C58 198 30 180 24 140C16 88 48 46 112 46Z" fill="#151a45" stroke="#4a529a" strokeWidth="1.6" />
        <path d="M118 52H322" stroke="#fff" strokeOpacity=".08" strokeWidth="3" strokeLinecap="round" />

        {/* Cruceta: izquierda y arriba = anterior; derecha y abajo = siguiente */}
        <rect x="78" y="94" width="54" height="22" rx="4" fill="#0a0e28" stroke="#3a4180" strokeWidth="1.2" />
        <rect x="94" y="78" width="22" height="54" rx="4" fill="#0a0e28" stroke="#3a4180" strokeWidth="1.2" />
        <path d="M99 105 l6 -5 v10z M111 105 l-6 5 v-10z" fill="#7882d0" />
        <g className={styles.gb} role="button" tabIndex={0} aria-label={labels.prev} onClick={() => onStep(-1)} onKeyDown={onActivate(() => onStep(-1))}>
          <rect className={styles.ring} x="78" y="94" width="27" height="22" rx="4" />
          <rect x="78" y="94" width="27" height="22" fill="transparent" />
        </g>
        <g className={styles.gb} role="button" tabIndex={0} aria-label={labels.next} onClick={() => onStep(1)} onKeyDown={onActivate(() => onStep(1))}>
          <rect className={styles.ring} x="105" y="94" width="27" height="22" rx="4" />
          <rect x="105" y="94" width="27" height="22" fill="transparent" />
        </g>
        <rect x="94" y="78" width="22" height="16" fill="transparent" onClick={() => onStep(-1)} />
        <rect x="94" y="116" width="22" height="16" fill="transparent" onClick={() => onStep(1)} />

        {/* START */}
        {slots.START === undefined ? (
          <g aria-hidden="true" pointerEvents="none" opacity={0.28}>
            <rect x="182" y="73" width="76" height="24" rx="12" fill="#1a2050" stroke="#3a4180" strokeWidth="1" />
            <text className={styles.letter} x="220" y="89" textAnchor="middle" style={{ fill: "#7882d0", fontSize: 11 }}>START</text>
          </g>
        ) : (
          <g className={styles.gb} role="button" tabIndex={0} aria-label={products[slots.START].name} aria-pressed={current === slots.START} onClick={() => onPick(slots.START!)} onKeyDown={onActivate(() => onPick(slots.START!))}>
            <title>{products[slots.START].name}</title>
            <rect className={styles.ring} x="177" y="69" width="86" height="34" rx="17" />
            <g className={`${styles.face} ${pressed === slots.START ? styles.press : ""}`}>
              <rect x="182" y="76" width="76" height="24" rx="12" fill="#05071a" opacity=".55" />
              <rect x="182" y="73" width="76" height="24" rx="12" fill={products[slots.START].color} />
              <path d="M200 78.5l9 6.5-9 6.5z" fill="#fff" />
              <text className={styles.letter} x="232" y="89" textAnchor="middle" style={{ fill: "#fff", fontSize: 11 }}>START</text>
            </g>
          </g>
        )}

        {/* Marca en miniatura */}
        <g transform="translate(209 51) scale(.14)" pointerEvents="none">
          <rect x="8" y="20" width="144" height="60" rx="9" fill="#F3EFE4" /><rect x="17" y="29" width="126" height="42" rx="5" fill="#070A1F" />
          <rect x="29" y="44" width="28" height="12" rx="2.5" fill="#F3EFE4" /><rect x="37" y="36" width="12" height="28" rx="2.5" fill="#F3EFE4" />
          <circle cx="114" cy="53" r="8" fill="#E5352B" /><circle cx="133" cy="53" r="8" fill="#19B5FF" />
        </g>

        {/* Pantalla LED: cuenta atrás hasta el siguiente producto (5 a 0, los puntos se apagan de izquierda a derecha) */}
        <g pointerEvents="none" aria-hidden="true">
          <rect x="188" y="111" width="64" height="33" rx="6" fill="#030813" stroke="#4a529a" strokeWidth="1.4" />
          <rect x="190.5" y="113.5" width="59" height="28" rx="4" fill="none" stroke="#000" strokeOpacity=".6" />
          <Digit x={207} y={116} ch={tens} />
          <Digit x={224} y={116} ch={digit} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} className={led !== null && i >= 5 - led ? styles.pipOn : styles.pip} cx={204 + i * 8} cy={137.5} r={2} />
          ))}
        </g>

        {/* Palancas: se ven como adorno hasta que se les asigna un producto (L3 y R3) */}
        {[["L3", 168, slots.L3], ["R3", 272, slots.R3]].map(([letter, x, i]) =>
          i === undefined ? (
            <g key={letter as string} pointerEvents="none">
              <circle cx={x as number} cy="132" r="12" fill="#0a0e28" stroke="#3a4180" strokeWidth="1.2" /><circle cx={x as number} cy="132" r="6" fill="#1a2050" />
            </g>
          ) : (
            <g key={letter as string}>{face(i as number, x as number, 132, letter as string)}</g>
          ))}

        {/* X arriba, Y izquierda, A derecha, B abajo = productos 365 */}
        {face(slots.X, 336, 76, "X")}
        {face(slots.Y, 306, 104, "Y")}
        {face(slots.A, 366, 104, "A")}
        {face(slots.B, 336, 132, "B")}
      </svg>
    </div>
  );
}
