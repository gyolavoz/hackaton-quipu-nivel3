// Paso 1 del embudo: filtro de "números redondos".
// Uso: node scripts/redondos.mjs data/quipus_hackathon.csv [--min 10] [--pct 0.8] [--base 10]
// Escribe public/redondos.json (solo resultados derivados: códigos y porcentajes, sin valores de cuerdas).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCSV, buildFichas, filtroNumerosRedondos, tablaSensibilidad, porcentajeRedondos } from "../src/lib/core.js";

const args = process.argv.slice(2);
const csvPath = args[0] ?? "data/quipus_hackathon.csv";
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : def; };
const params = { minCuerdas: opt("--min", 10), minPorcentaje: opt("--pct", 0.8), base: opt("--base", 10) };

const fichas = buildFichas(parseCSV(readFileSync(csvPath, "utf8")));
const evaluadas = fichas.filter(f => porcentajeRedondos(f, params.base).conValor >= params.minCuerdas).length;
const pasan = filtroNumerosRedondos(fichas, params)
  .sort((a, b) => b.porcentaje - a.porcentaje || b.conValor - a.conValor)
  .map(r => ({ codigo_qu: r.ficha.codigo_qu, codigo_kh: r.ficha.codigo_kh, cuerdas: r.ficha.n,
               conValor: r.conValor, redondos: r.redondos, porcentaje: +r.porcentaje.toFixed(3) }));
const sensibilidad = tablaSensibilidad(fichas, { base: params.base });

console.log(`Fichas: ${fichas.length} | evaluadas (>= ${params.minCuerdas} cuerdas con valor): ${evaluadas}`);
console.log(`Pasan el filtro (>= ${params.minPorcentaje * 100}% múltiplos de ${params.base}): ${pasan.length}`);
console.table(pasan);
console.log("Tabla de sensibilidad (fichas que pasan con cada combinación):");
console.table(sensibilidad);

mkdirSync("public", { recursive: true });
writeFileSync("public/redondos.json", JSON.stringify({
  generado: new Date().toISOString(), parametros: params,
  resumen: { fichas: fichas.length, evaluadas, pasan: pasan.length },
  pasan, sensibilidad,
}, null, 1));
