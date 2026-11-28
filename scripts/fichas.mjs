// Paso 2 del embudo: datos para dibujar Huánuco y las fichas que pasan el filtro de números redondos.
// Uso: node scripts/fichas.mjs data/quipus_hackathon.csv data/huanuco-QU10001.csv
// Escribe public/fichas.json. Publicar las cuerdas de estas fichas fue confirmado con la organización
// (checkpoint del sábado 28): solo las fichas candidatas, no el corpus.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCSV, buildFichas, filtroNumerosRedondos, rasgosForma, pruebaMezclasHuanuco, benjaminiHochberg,
  evaluarFormaHuanuco, HUANUCO_REF, RASGOS_META } from "../src/lib/core.js";

const args = process.argv.slice(2);
const [csvPath = "data/quipus_hackathon.csv", huPath = "data/huanuco-QU10001.csv"] = args.filter(a => !a.startsWith("--") && !/^\d+$/.test(a));
const iM = args.indexOf("--mezclas");
const nMezclas = iM >= 0 ? Number(args[iM + 1]) : 20000;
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

// Regla oficial de 6 rasgos (congelada el 28 nov, 10:08): mismo cálculo que el dashboard (semillas 1000 + i).
const ordenDashboard = filtroNumerosRedondos(fichas, { minCuerdas: 10, minPorcentaje: 0.8, base: 10 }); // mismo orden y semillas que el dashboard
const oficial = ordenDashboard.map((r, i) => {
  const ev = pruebaMezclasHuanuco(r.ficha, {}, { nMezclas, seed: 1000 + i });
  return { kh: r.ficha.codigo_kh, ev };
});
for (const m of RASGOS_META) {
  const q = benjaminiHochberg(oficial.map(o => o.ev[m.pKey]));
  oficial.forEach((o, i) => (o.ev[m.qKey] = q[i]));
}
oficial.forEach(o => {
  o.rasgos = RASGOS_META.map(m => ({ key: m.key, label: m.label, presente: o.ev.rasgos[m.key],
    p: +o.ev[m.pKey].toFixed(4), q: +o.ev[m.qKey].toFixed(4), sig: o.ev.rasgos[m.key] && o.ev[m.qKey] < 0.05 }));
  o.nSig = o.rasgos.filter(x => x.sig).length;
  o.nPresentes = o.ev.nPresentes;
});
oficial.sort((a, b) => (b.nSig - a.nSig) || (b.nPresentes - a.nPresentes) || (b.ev.puntaje - a.ev.puntaje));
const oficialPorKh = Object.fromEntries(oficial.map((o, i) => [o.kh, {
  rank: i + 1, nSig: o.nSig, nPresentes: o.nPresentes, rasgos: o.rasgos, nMezclas,
}]));
const refHuanuco = evaluarFormaHuanuco(HUANUCO_REF);

const salida = {
  generado: new Date().toISOString(),
  aviso: notas.aviso, criterio: notas.criterio,
  huanuco: { codigo: "QU10001", nombre: "Huánuco (modelo, reconstrucción moderna)", bloques: bloqueHuanuco,
             cuerdas: huanuco, rasgos: rasgosForma(huanuco),
             rasgosOficiales: RASGOS_META.map(m => ({ key: m.key, label: m.label, presente: refHuanuco.rasgos[m.key] })),
             nPresentes: refHuanuco.nPresentes },
  candidatas: candidatas.map(r => ({
    codigo_qu: r.ficha.codigo_qu, codigo_kh: r.ficha.codigo_kh, porcentajeRedondos: +r.porcentaje.toFixed(3),
    cuerdas: r.ficha.cuerdas.map(limpiar), rasgos: rasgosForma(r.ficha.cuerdas),
    revision: notas.fichas[r.ficha.codigo_kh] ?? { parecido: "sin revisar", nota: "" },
    oficial: oficialPorKh[r.ficha.codigo_kh],
  })),
};
salida.candidatas.sort((a, b) => a.oficial.rank - b.oficial.rank);

console.log(`Huánuco: ${huanuco.length} cuerdas, rasgos:`, salida.huanuco.rasgos);
console.table(salida.candidatas.map(c => ({ oficial: c.oficial.rank, ficha: c.codigo_kh,
  significativos: c.oficial.rasgos.filter(x => x.sig).map(x => x.label).join(", ") || "-",
  presentes: `${c.oficial.nPresentes}/6`, visual: c.revision.parecido })));
mkdirSync("public", { recursive: true });
writeFileSync("public/fichas.json", JSON.stringify(salida));
