// Paso 2 del embudo: datos para dibujar Huánuco y las fichas que pasan el filtro de números redondos.
// Uso: node scripts/fichas.mjs data/quipus_hackathon.csv data/huanuco-QU10001.csv
// Escribe public/fichas.json. Publicar las cuerdas de estas fichas fue confirmado con la organización
// (checkpoint del sábado 28): solo las fichas candidatas, no el corpus.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCSV, buildFichas, filtroNumerosRedondos, rasgosForma } from "../src/lib/core.js";

const [csvPath = "data/quipus_hackathon.csv", huPath = "data/huanuco-QU10001.csv"] = process.argv.slice(2);
const fichas = buildFichas(parseCSV(readFileSync(csvPath, "utf8")));
const candidatas = filtroNumerosRedondos(fichas, { minCuerdas: 10, minPorcentaje: 0.8, base: 10 })
  .sort((a, b) => b.porcentaje - a.porcentaje || b.conValor - a.conValor);

// Huánuco: solo cuerdas de nivel 1 (como el corpus); las subsidiarias 3.1 y 4.1 quedan fuera.
// Grupos según el diagrama "Quipu de Huánuco" (Open Quipu); las distancias son ilustrativas.
const grupoHuanuco = n => n <= 2 ? 1 : n <= 6 ? 2 : n <= 12 ? 3 : n <= 21 ? 4 : n <= 24 ? 5 : n === 25 ? 6 : 7;
const bloqueHuanuco = { 1: "Estatal", 2: "Estatal", 3: "Local", 4: "Local", 5: "Fuera de la suma", 6: "Estatal", 7: "Local" };
const huanuco = parseCSV(readFileSync(huPath, "utf8"))
  .filter(r => Number.isInteger(Number(r.cuerda)))
  .map(r => ({ posicion: Number(r.cuerda), grupo: grupoHuanuco(Number(r.cuerda)), color: r.color_ascher, valor: Number(r.valor) }));

const notas = JSON.parse(readFileSync("notas/revision-paso2.json", "utf8"));
const limpiar = c => ({ posicion: c.posicion, grupo: c.grupo_ordinal ?? c.grupo, color: c.color, valor: c.valor });

const salida = {
  generado: new Date().toISOString(),
  aviso: notas.aviso, criterio: notas.criterio,
  huanuco: { codigo: "QU10001", nombre: "Huánuco (modelo, reconstrucción moderna)", bloques: bloqueHuanuco,
             cuerdas: huanuco, rasgos: rasgosForma(huanuco) },
  candidatas: candidatas.map(r => ({
    codigo_qu: r.ficha.codigo_qu, codigo_kh: r.ficha.codigo_kh, porcentajeRedondos: +r.porcentaje.toFixed(3),
    cuerdas: r.ficha.cuerdas.map(limpiar), rasgos: rasgosForma(r.ficha.cuerdas),
    revision: notas.fichas[r.ficha.codigo_kh] ?? { parecido: "sin revisar", nota: "" },
  })),
};
const orden = { alto: 0, medio: 1, bajo: 2, "sin revisar": 3 };
salida.candidatas.sort((a, b) => orden[a.revision.parecido] - orden[b.revision.parecido]);

console.log(`Huánuco: ${huanuco.length} cuerdas, rasgos:`, salida.huanuco.rasgos);
console.table(salida.candidatas.map(c => ({ ficha: c.codigo_kh, parecido: c.revision.parecido, grupos: c.rasgos.grupos,
  paresIguales: c.rasgos.paresIguales, sumasRepetidas: c.rasgos.sumasRepetidas.join(","), jerarquias: c.rasgos.jerarquias.join("; "),
  cierre: c.rasgos.cierreParFinal })));
mkdirSync("public", { recursive: true });
writeFileSync("public/fichas.json", JSON.stringify(salida));
