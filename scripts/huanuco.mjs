// Prueba de cordura: la regla debe reproducir el modelo de Huánuco antes de ir al corpus.
// Uso: node scripts/huanuco.mjs data/huanuco-QU10001.csv
import { readFileSync } from "node:fs";
import { parseCSV, scoreDosBloques } from "../src/lib/core.js";

const filas = parseCSV(readFileSync(process.argv[2] ?? "data/huanuco-QU10001.csv", "utf8"));
const enResumen = filas.filter(f => f.tramo_comparado !== "fuera_del_resumen");
const valores = enResumen.map(f => Number(f.valor));

const sinCola = scoreDosBloques(valores, { cola: 0 });
const conCola = scoreDosBloques(valores, { cola: 2 });
console.log("Cuerdas en el resumen:", enResumen.map(f => f.cuerda).join(" "));
console.log("Sin cola:", sinCola);
console.log("Con cola (25 y 26):", conCola, "-> esperado A=2000, B=1880");
