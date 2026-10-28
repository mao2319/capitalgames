import type { ScreenType } from "@/content/catalog";

// Pantallas de EJEMPLO dibujadas como SVG. No contienen datos ni cifras reales.
// Cada producto elige uno de estos tipos en /admin (campo screen). Se reemplazan por capturas reales
// cuando estén disponibles (campo cover_media_id).
const INK = "#1b2040";
const SOFT = "#e8eaf4";
const MID = "#c5c9de";

type Id = ScreenType;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function frame(c: string, body: string, w: number, h: number, wide: boolean) {
  const bar = wide ? 10 : 9;
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect width="${w}" height="${h}" fill="#f6f7fb"/>
    <rect width="${w}" height="${bar}" fill="${INK}"/><circle cx="6" cy="${bar / 2}" r="2" fill="${c}"/>
    <rect x="12" y="${bar / 2 - 1.3}" width="26" height="2.6" rx="1.3" fill="#fff" opacity=".7"/>
    ${body}</svg>`;
}

export const LAPTOP: Record<Id, (c: string) => string> = {
  store: (c) =>
    frame(c, range(3).map((i) => range(2).map((j) =>
      `<g transform="translate(${8 + i * 50} ${18 + j * 40})"><rect width="44" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="4" y="4" width="36" height="16" rx="2" fill="${i === 1 && j === 0 ? c : SOFT}"/><rect x="4" y="24" width="24" height="2.4" rx="1.2" fill="${INK}"/><rect x="4" y="28.5" width="14" height="2" rx="1" fill="${MID}"/></g>`).join("")).join("") +
      `<rect x="8" y="96" width="30" height="8" rx="4" fill="${c}"/>`, 160, 100, true),
  delivery: (c) =>
    frame(c, range(4).map((i) =>
      `<g transform="translate(6 ${16 + i * 20})"><rect width="64" height="17" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><circle cx="9" cy="8.5" r="4.5" fill="${i === 0 ? c : SOFT}"/><rect x="18" y="5" width="30" height="2.4" rx="1.2" fill="${INK}"/><rect x="18" y="10" width="20" height="2" rx="1" fill="${MID}"/></g>`).join("") +
      `<rect x="76" y="16" width="78" height="78" rx="4" fill="${SOFT}"/><path d="M84 84 L104 60 L124 66 L144 30" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="144" cy="30" r="4.5" fill="${INK}"/><circle cx="84" cy="84" r="3.5" fill="${c}"/>`, 160, 100, true),
  pos: (c) =>
    frame(c, range(4).map((i) => range(3).map((j) =>
      `<rect x="${6 + i * 28}" y="${16 + j * 26}" width="24" height="22" rx="3" fill="${(i + j) % 5 === 2 ? c : "#fff"}" stroke="${MID}" stroke-width=".6"/>`).join("")).join("") +
      `<rect x="122" y="14" width="34" height="84" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>` +
      range(5).map((i) => `<rect x="127" y="${20 + i * 8}" width="${i % 2 ? 18 : 24}" height="2.4" rx="1.2" fill="${MID}"/>`).join("") +
      `<rect x="127" y="84" width="24" height="9" rx="4.5" fill="${c}"/>`, 160, 100, true),
  form: (c) =>
    frame(c, `<line x1="30" y1="24" x2="130" y2="24" stroke="${MID}" stroke-width="1.4"/>` +
      [30, 80, 130].map((x, i) => `<circle cx="${x}" cy="24" r="5" fill="${i === 0 ? c : "#fff"}" stroke="${i === 0 ? c : MID}" stroke-width="1"/>`).join("") +
      range(3).map((i) => `<rect x="30" y="${38 + i * 17}" width="100" height="11" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join("") +
      `<rect x="30" y="92" width="34" height="8" rx="4" fill="${c}"/>`, 160, 100, true),
  game: (c) =>
    `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="100" fill="#0b1030"/>${[[12, 14], [40, 28], [70, 10], [98, 22], [128, 12], [148, 30], [24, 44], [112, 40]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.1" fill="#fff" opacity=".8"/>`).join("")}<circle cx="124" cy="26" r="11" fill="#FFB300"/><path d="M0 78 Q30 66 60 76 T120 74 T160 70 V100 H0Z" fill="#1a2250"/><path d="M0 88 Q40 80 80 88 T160 84 V100 H0Z" fill="#10163b"/><rect x="38" y="52" width="9" height="22" rx="2" fill="${c}"/><circle cx="42.5" cy="48" r="5" fill="#F3EFE4"/><rect x="8" y="8" width="44" height="5" rx="2.5" fill="#fff" opacity=".18"/><rect x="8" y="8" width="30" height="5" rx="2.5" fill="${c}"/></svg>`,
};

export const PHONE: Record<Id, (c: string) => string> = {
  store: (c) =>
    frame(c, range(2).map((i) => range(2).map((j) =>
      `<g transform="translate(${6 + j * 26} ${16 + i * 40})"><rect width="22" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="3" y="3" width="16" height="16" rx="2" fill="${i === 0 && j === 1 ? c : SOFT}"/><rect x="3" y="23" width="12" height="2.2" rx="1" fill="${INK}"/></g>`).join("")).join(""), 60, 120, false),
  delivery: (c) =>
    frame(c, `<rect x="5" y="14" width="50" height="40" rx="3" fill="${SOFT}"/><path d="M10 48 L26 32 L40 36 L50 20" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>` +
      range(2).map((i) => `<rect x="5" y="${60 + i * 22}" width="50" height="18" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join(""), 60, 120, false),
  pos: (c) =>
    frame(c, range(2).map((i) => range(2).map((j) =>
      `<rect x="${5 + j * 26}" y="${14 + i * 24}" width="24" height="21" rx="3" fill="${i + j === 1 ? c : "#fff"}" stroke="${MID}" stroke-width=".6"/>`).join("")).join("") +
      `<rect x="5" y="66" width="50" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="9" y="88" width="42" height="8" rx="4" fill="${c}"/>`, 60, 120, false),
  form: (c) =>
    frame(c, range(3).map((i) => `<rect x="6" y="${16 + i * 20}" width="48" height="14" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join("") +
      `<rect x="6" y="84" width="48" height="10" rx="5" fill="${c}"/>`, 60, 120, false),
  game: (c) =>
    `<svg viewBox="0 0 60 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="60" height="120" fill="#0b1030"/><circle cx="46" cy="22" r="8" fill="#FFB300"/>${[[10, 12], [24, 30], [40, 50], [14, 60], [50, 70]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="1" fill="#fff" opacity=".8"/>`).join("")}<path d="M0 96 Q20 88 40 94 T60 92 V120 H0Z" fill="#1a2250"/><rect x="22" y="68" width="9" height="22" rx="2" fill="${c}"/><circle cx="26.5" cy="64" r="5" fill="#F3EFE4"/></svg>`,
};
