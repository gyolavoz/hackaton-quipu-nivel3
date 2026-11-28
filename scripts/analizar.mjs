// Uso: node scripts/analizar.mjs data/quipus_hackathon.csv [--mezclas 1000] [--cola 0|2]
// Lee el CSV oficial (NO se sube al repo), aplica la regla y la prueba de mezclas,
// y escribe public/resultados.json o la ruta de --salida (solo resultados derivados).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCSV, buildFichas, pruebaMezclas, benjaminiHochberg, scoreDosBloques } from "../src/lib/core.js";

const args = process.argv.slice(2);
const csvPath = args[0] ?? "data/quipus_hackathon.csv";
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : def; };
const nMezclas = opt("--mezclas", 1000);
const cola = opt("--cola", 0);
const iS = args.indexOf("--salida");
const salida = iS >= 0 ? args[iS + 1] : "public/resultados.json";

// Filtros del uso del corpus (documentarlos en USO_DEL_CORPUS.md)
const FILTRO = { minCuerdas: 15, maxCuerdas: 60, minCompletitud: 0.8 };

const fichas = buildFichas(parseCSV(readFileSync(csvPath, "utf8")));
const elegibles = fichas.filter(f =>
  f.n >= FILTRO.minCuerdas && f.n <= FILTRO.maxCuerdas && f.completitud >= FILTRO.minCompletitud);

const t0 = Date.now();
const res = elegibles.map((f, i) => {
  const valores = f.cuerdas.map(c => c.valor);
  const r = pruebaMezclas(valores, { cola }, { nMezclas, seed: 1000 + i });
  return { codigo_qu: f.codigo_qu, codigo_kh: f.codigo_kh, n: f.n,
           completitud: +f.completitud.toFixed(3), desbalance: +r.desbalance.toFixed(4),
           corte: r.corte, A: r.A, B: r.B, p: r.p, nulos: r.nulos };
});
const q = benjaminiHochberg(res.map(r => r.p));
res.forEach((r, i) => (r.q = +q[i].toFixed(4)));
res.sort((a, b) => a.p - b.p || a.desbalance - b.desbalance);

const ingenuo = res.filter(r => r.desbalance < 0.02).length;
const sobreviven = res.filter(r => r.q < 0.05).length;
console.log(`Fichas totales: ${fichas.length} | elegibles: ${elegibles.length}`);
console.log(`Regla ingenua (desbalance < 2%): ${ingenuo} | sobreviven a mezclas (q < 0.05): ${sobreviven}`);
console.log(`Tiempo: ${((Date.now() - t0) / 1000).toFixed(1)} s con ${nMezclas} mezclas por ficha`);
console.table(res.slice(0, 10).map(({ nulos, ...r }) => r));

mkdirSync("public", { recursive: true });
writeFileSync(salida, JSON.stringify({
  generado: new Date().toISOString(), parametros: { ...FILTRO, nMezclas, cola },
  resumen: { fichas: fichas.length, elegibles: elegibles.length, ingenuo, sobreviven },
  resultados: res,
}, null, 1));
