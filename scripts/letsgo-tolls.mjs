// Genera src/content/letsgo/tolls.json con los datos abiertos actuales.
// Uso: node scripts/letsgo-tolls.mjs [invias.json ani.json]  (sin archivos, los descarga)
import { readFileSync, writeFileSync } from "node:fs";
import { buildTolls, TOLL_SOURCES } from "../src/lib/letsgo-tolls.ts";

const [inviasFile, aniFile] = process.argv.slice(2);
const load = async (file, url) => (file ? JSON.parse(readFileSync(file, "utf8")) : (await fetch(url)).json());
const tolls = buildTolls(await load(inviasFile, TOLL_SOURCES.invias), await load(aniFile, TOLL_SOURCES.ani));
writeFileSync(new URL("../src/content/letsgo/tolls.json", import.meta.url), JSON.stringify({ version: 1, tolls }, null, 1) + "\n");
console.log(`${tolls.length} peajes · ANI ${tolls.filter((t) => t.src === "ANI").length}`);
