// Avisa a los buscadores que usan IndexNow (Bing, Yandex, Seznam, Naver…) que
// las páginas del sitio cambiaron, para que las vuelvan a leer en horas y no en
// días. Corre después de cada deploy a producción (ver
// .github/workflows/deploy-production.yml).
//
// La clave es pública por diseño: el archivo public/<clave>.txt (que contiene la
// misma clave) prueba que el aviso viene del dueño del sitio.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://capitalgamescolombia.com").replace(/\/$/, "");
const PUBLIC_DIR = join(import.meta.dirname, "..", "public");

function findKey() {
  for (const name of readdirSync(PUBLIC_DIR)) {
    const match = /^([0-9a-f]{32})\.txt$/.exec(name);
    if (match && readFileSync(join(PUBLIC_DIR, name), "utf8").trim() === match[1]) return match[1];
  }
  throw new Error("Falta el archivo de clave de IndexNow en public/ (<clave>.txt con la clave adentro).");
}

async function sitemapUrls() {
  const response = await fetch(`${SITE}/sitemap.xml`);
  if (!response.ok) throw new Error(`No se pudo leer el sitemap (${response.status}).`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim()).filter((url) => url.startsWith(SITE));
}

const key = findKey();
// El archivo de clave tiene que estar publicado antes de avisar.
const check = await fetch(`${SITE}/${key}.txt`);
if (!check.ok || (await check.text()).trim() !== key) throw new Error(`${SITE}/${key}.txt no está publicado todavía.`);

const urlList = await sitemapUrls();
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
});
// 200: recibido; 202: recibido, la clave se valida después.
if (response.status !== 200 && response.status !== 202) throw new Error(`IndexNow respondió ${response.status}: ${await response.text()}`);
console.log(`IndexNow (${response.status}): ${urlList.length} páginas avisadas.`);
for (const url of urlList) console.log(`  ${url}`);
