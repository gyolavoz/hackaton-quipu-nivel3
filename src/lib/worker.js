import { pruebaMezclasHuanuco, benjaminiHochberg, RASGOS_META } from "./core.js";

self.onmessage = (event) => {
  const { type, fichas, opts, nMezclas, runId } = event.data || {};
  if (type !== "run" || !Array.isArray(fichas)) return;

  const total = fichas.length;
  const raw = [];
  for (let i = 0; i < total; i++) {
    const f = fichas[i];
    const r = pruebaMezclasHuanuco(f, opts, { nMezclas, seed: 1000 + i });
    raw.push({
      codigo_qu: f.codigo_qu,
      codigo_kh: f.codigo_kh,
      alias: f.alias,
      esReferencia: Boolean(f.esReferencia),
      n: f.n,
      grupos: f.grupos ? f.grupos.length : 1,
      ...r,
    });
    self.postMessage({ type: "progress", runId, done: i + 1, total });
  }

  // Benjamini-Hochberg independiente por cada uno de los 6 rasgos y el puntaje exploratorio,
  // calculado estrictamente sobre las fichas del corpus arqueológico (excluye QU1001).
  const corpusIdx = [];
  raw.forEach((r, i) => {
    if (!r.esReferencia) {
      corpusIdx.push(i);
    } else {
      r.q = null;
      for (const m of RASGOS_META) r[m.qKey] = null;
      r.nSig = RASGOS_META.filter(m => r.rasgos[m.key] && r[m.pKey] < 0.05).length;
    }
  });

  if (corpusIdx.length) {
    const qExp = benjaminiHochberg(corpusIdx.map(i => raw[i].p));
    corpusIdx.forEach((origI, j) => { raw[origI].q = qExp[j]; });

    for (const m of RASGOS_META) {
      const qTrait = benjaminiHochberg(corpusIdx.map(i => raw[i][m.pKey]));
      corpusIdx.forEach((origI, j) => { raw[origI][m.qKey] = qTrait[j]; });
    }

    corpusIdx.forEach((origI) => {
      const r = raw[origI];
      r.nSig = RASGOS_META.filter(m => r.rasgos[m.key] && r[m.qKey] !== null && r[m.qKey] < 0.05).length;
    });
  }

  raw.sort((a, b) =>
    (b.nSig - a.nSig) ||
    (b.nPresentes - a.nPresentes) ||
    (b.puntaje - a.puntaje) ||
    (a.p - b.p)
  );
  self.postMessage({ type: "done", runId, resultados: raw });
};
